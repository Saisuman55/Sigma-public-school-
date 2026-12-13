import { NextResponse, type NextRequest } from "next/server";
import {
  hasValidCheckoutRefCookie,
  issueApplicationAccessToken,
  readFormAccessToken,
  setFormAccessCookie,
  verifyApplicationAccessToken,
} from "@/lib/payments/access-token";
import { activateFormEntitlementAndQueueEmail } from "@/lib/payments/entitlement-service";
import {
  getYoupiConfig,
  getYoupiPaymentStatus,
  isYoupiConfigured,
} from "@/lib/payments/youpi-pg";
import { createServiceRoleClient } from "@/lib/supabase/admin";

function maskParentEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 1) return trimmed ? "***" : null;
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ reference: string }> }
) {
  const { reference } = await context.params;
  if (!/^SPS-ADM-PAY-[A-F0-9]{12}$/.test(reference)) {
    return NextResponse.json(
      { error: "Invalid payment reference format." },
      { status: 400 }
    );
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Payment service unavailable." },
      { status: 503 }
    );
  }

  const { data: order, error } = await supabaseAdmin
    .from("admission_payment_orders")
    .select(
      "id, payment_reference, gateway_provider, gateway_order_id, payment_method, utr_reference, academic_session, applying_class, amount_paise, currency, payment_environment, payment_status, verification_type, expires_at, created_at, paid_at, verified_at, admission_application_id, parent_email, parent_email_normalized"
    )
    .eq("payment_reference", reference)
    .maybeSingle();

  if (error || !order) {
    return NextResponse.json(
      { error: "Payment record not found." },
      { status: 404 }
    );
  }

  // Verify authorization before exposing any parent-specific payment info or receipt
  const existingCookieToken = readFormAccessToken(request);
  let hasValidFormAccess = false;
  if (existingCookieToken) {
    const check = await verifyApplicationAccessToken(supabaseAdmin, {
      rawToken: existingCookieToken,
    });
    if (check.ok && check.paymentOrderId === order.id) {
      hasValidFormAccess = true;
    }
  }
  const hasCheckoutCookie = hasValidCheckoutRefCookie(
    request,
    order.payment_reference
  );

  if (!hasValidFormAccess && !hasCheckoutCookie) {
    return NextResponse.json(
      {
        error:
          "Unauthorized. Please verify your registered email address to access this payment or receipt.",
      },
      { status: 401 }
    );
  }

  // Automatic status sync with YouPI-PG when configured and order is not yet terminal
  const youpiCfg = getYoupiConfig();
  if (
    isYoupiConfigured(youpiCfg) &&
    order.gateway_order_id &&
    !order.gateway_order_id.startsWith("DIRECT-") &&
    !order.gateway_order_id.startsWith("MOCK-") &&
    order.payment_status !== "paid" &&
    order.payment_status !== "failed" &&
    order.payment_status !== "expired"
  ) {
    const syncRes = await getYoupiPaymentStatus(order.gateway_order_id);
    if (syncRes.ok) {
      const d = syncRes.data;
      const rawStatus = d.status.toUpperCase();
      const isReconciled =
        rawStatus === "RECONCILED" ||
        d.settlementState === "RECONCILED" ||
        (rawStatus === "SUCCESS" &&
          (!youpiCfg.manualReviewRequired || (d.verificationLevel ?? 0) >= 2));

      if (isReconciled) {
        const nowIso = new Date().toISOString();
        const verifiedAt = d.completedAt || nowIso;
        await supabaseAdmin
          .from("admission_payment_orders")
          .update({
            payment_status: "paid",
            verification_type: "AUTOMATIC_PG",
            utr_reference: d.utr || order.utr_reference || "",
            paid_at: order.paid_at || verifiedAt,
            verified_at: order.verified_at || verifiedAt,
            gateway_last_checked_at: nowIso,
          })
          .eq("id", order.id);

        order.payment_status = "paid";
        order.verification_type = "AUTOMATIC_PG";
        order.paid_at = order.paid_at || verifiedAt;
        order.verified_at = order.verified_at || verifiedAt;
        if (d.utr) order.utr_reference = d.utr;

        await activateFormEntitlementAndQueueEmail(
          supabaseAdmin,
          order,
          verifiedAt
        );
      } else if (rawStatus === "FAILED" || rawStatus === "CANCELLED") {
        await supabaseAdmin
          .from("admission_payment_orders")
          .update({
            payment_status: "failed",
            verification_type: "REJECTED",
            gateway_last_checked_at: new Date().toISOString(),
          })
          .eq("id", order.id);
        order.payment_status = "failed";
        order.verification_type = "REJECTED";
      } else if (rawStatus === "EXPIRED") {
        await supabaseAdmin
          .from("admission_payment_orders")
          .update({
            payment_status: "expired",
            gateway_last_checked_at: new Date().toISOString(),
          })
          .eq("id", order.id);
        order.payment_status = "expired";
      }
    }
  }

  const [{ data: outboxRow }, { data: draftRow }, { data: auditRows }] =
    await Promise.all([
      supabaseAdmin
        .from("email_outbox")
        .select("status")
        .eq("payment_order_id", order.id)
        .eq("email_kind", "ADMISSION_FORM_PAYMENT_CONFIRMED")
        .maybeSingle(),
      supabaseAdmin
        .from("admission_form_drafts")
        .select("form_status, created_at")
        .eq("payment_order_id", order.id)
        .maybeSingle(),
      supabaseAdmin
        .from("payment_audit_logs")
        .select("action, created_at")
        .eq("payment_order_id", order.id)
        .order("created_at", { ascending: true }),
    ]);

  const auditMap = new Map<string, string>();
  for (const row of (auditRows ?? []) as Array<{
    action?: string;
    created_at?: string;
  }>) {
    if (row.action && row.created_at && !auditMap.has(row.action)) {
      auditMap.set(row.action, row.created_at);
    }
  }

  const createdAt = (order as { created_at?: string | null }).created_at ?? null;
  const isReview =
    order.payment_status === "under_review" ||
    order.payment_status === "manual_verification_required";
  const isPaid = order.payment_status === "paid";
  const isFailedOrExpired =
    order.payment_status === "failed" || order.payment_status === "expired";

  const initiatedAt =
    auditMap.get("GATEWAY_ORDER_CREATED") ??
    (order.gateway_order_id ? createdAt : null);
  const underVerificationAt =
    auditMap.get("PARENT_UTR_SUBMITTED") ??
    auditMap.get("YOUPI_WEBHOOK_OBSERVED_SUCCESS") ??
    auditMap.get("YOUPI_WEBHOOK_MANUAL_REVIEW") ??
    null;
  const verifiedAt = isPaid ? order.verified_at || order.paid_at || null : null;
  const draftCreatedAt = (draftRow as { created_at?: string | null } | null)
    ?.created_at;
  const formUnlockedAt = isPaid ? draftCreatedAt || verifiedAt : null;

  const timeline = [
    {
      key: "order_created",
      label: "Order created",
      completed: Boolean(createdAt),
      active: order.payment_status === "created",
      error: false,
      timestamp: createdAt,
    },
    {
      key: "payment_initiated",
      label: "Payment initiated",
      completed: Boolean(initiatedAt),
      active: false,
      error: false,
      timestamp: initiatedAt,
    },
    {
      key: "awaiting_payment",
      label: "Awaiting payment",
      completed: isReview || isPaid,
      active: order.payment_status === "pending",
      error: isFailedOrExpired,
      timestamp: order.payment_status === "pending" ? initiatedAt : null,
    },
    {
      key: "under_verification",
      label: "Under verification",
      completed: isPaid && Boolean(underVerificationAt || order.utr_reference),
      active: isReview,
      error: false,
      timestamp: underVerificationAt,
    },
    {
      key: "payment_verified",
      label: "Payment verified",
      completed: isPaid,
      active: false,
      error: false,
      timestamp: verifiedAt,
    },
    {
      key: "form_unlocked",
      label: "Admission form unlocked",
      completed: isPaid && Boolean(formUnlockedAt),
      active: false,
      error: false,
      timestamp: formUnlockedAt,
    },
  ];

  const isDirectUpi = Boolean(order.gateway_order_id?.startsWith("DIRECT-"));
  const directVpa = process.env.DIRECT_UPI_VPA?.trim() || "";
  const directPayee =
    process.env.DIRECT_UPI_PAYEE_NAME?.trim() || "Sigma Public School";
  const directQrUriOverride = process.env.DIRECT_UPI_QR_URI?.trim() || "";
  const isMerchantUpi = process.env.DIRECT_UPI_IS_MERCHANT === "true";
  const amountInrStr = (order.amount_paise / 100).toFixed(2);
  const upiIntentUrl =
    isDirectUpi &&
    directVpa &&
    (order.payment_status === "created" || order.payment_status === "pending")
      ? isMerchantUpi
        ? `upi://pay?pa=${encodeURIComponent(directVpa)}&pn=${encodeURIComponent(
            directPayee
          )}&am=${amountInrStr}&cu=INR&tn=${encodeURIComponent(order.payment_reference)}`
        : directQrUriOverride.startsWith("upi://pay?")
          ? directQrUriOverride
          : `upi://pay?pa=${encodeURIComponent(directVpa)}&pn=${encodeURIComponent(
              directPayee
            )}&mc=0000&mode=02&purpose=00&cu=INR`
      : null;

  const responsePayload = {
    paymentReference: order.payment_reference,
    gatewayProvider:
      (order as { gateway_provider?: string }).gateway_provider ??
      (isDirectUpi ? "direct_upi" : "upi_gateway"),
    paymentMethod:
      (order as { payment_method?: string }).payment_method ??
      (isDirectUpi ? "direct_upi" : "upi_generic"),
    maskedParentEmail: maskParentEmail(order.parent_email),
    academicSession: order.academic_session,
    applyingClass: order.applying_class,
    amountPaise: order.amount_paise,
    currency: order.currency,
    environment: order.payment_environment,
    status: order.payment_status,
    verificationType: order.verification_type,
    expiresAt: order.expires_at,
    createdAt: (order as { created_at?: string | null }).created_at ?? null,
    paidAt: order.paid_at,
    verifiedAt: order.verified_at,
    applicationSubmitted: Boolean(order.admission_application_id),
    emailDeliveryStatus: outboxRow?.status ?? null,
    draftStatus: draftRow?.form_status ?? "form_purchased",
    isDirectUpi,
    utrReference: order.utr_reference || null,
    gatewayTransactionRef:
      !isDirectUpi && isPaid ? order.gateway_order_id || null : null,
    timeline,
    directUpi: isDirectUpi
      ? {
          configured: Boolean(directVpa),
          vpa: directVpa || null,
          payeeName: directPayee,
          upiIntentUrl,
        }
      : null,
    hasActiveSession: false,
  };

  // Issue secure HttpOnly cookie ONLY if server-verified paid & not yet applied
  // Never return the raw token in JSON or URLs
  if (order.payment_status === "paid" && !order.admission_application_id) {
    await supabaseAdmin.from("admission_form_drafts").upsert(
      {
        payment_order_id: order.id,
        academic_session: order.academic_session,
        applying_class: order.applying_class,
        form_status: "form_purchased",
      },
      { onConflict: "payment_order_id", ignoreDuplicates: true }
    );

    const res = NextResponse.json({
      ...responsePayload,
      hasActiveSession: true,
    });

    if (!hasValidFormAccess) {
      const issued = await issueApplicationAccessToken(supabaseAdmin, {
        paymentOrderId: order.id,
        academicSession: order.academic_session,
        applyingClass: order.applying_class,
      });
      if (issued) {
        setFormAccessCookie(res, issued.rawToken, issued.expiresAt);
      }
    }
    return res;
  }

  return NextResponse.json(responsePayload);
}
