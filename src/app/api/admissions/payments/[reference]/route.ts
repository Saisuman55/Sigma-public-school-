import { NextResponse, type NextRequest } from "next/server";
import {
  issueApplicationAccessToken,
  readFormAccessToken,
  setFormAccessCookie,
  verifyApplicationAccessToken,
} from "@/lib/payments/access-token";
import { createServiceRoleClient } from "@/lib/supabase/admin";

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
      "id, payment_reference, gateway_order_id, utr_reference, academic_session, applying_class, amount_paise, currency, payment_environment, payment_status, verification_type, expires_at, paid_at, verified_at, admission_application_id"
    )
    .eq("payment_reference", reference)
    .maybeSingle();

  if (error || !order) {
    return NextResponse.json(
      { error: "Payment record not found." },
      { status: 404 }
    );
  }

  const [{ data: outboxRow }, { data: draftRow }] = await Promise.all([
    supabaseAdmin
      .from("email_outbox")
      .select("status")
      .eq("payment_order_id", order.id)
      .eq("email_kind", "ADMISSION_FORM_PAYMENT_CONFIRMED")
      .maybeSingle(),
    supabaseAdmin
      .from("admission_form_drafts")
      .select("form_status")
      .eq("payment_order_id", order.id)
      .maybeSingle(),
  ]);

  const isDirectUpi = Boolean(order.gateway_order_id?.startsWith("DIRECT-"));
  const directVpa = process.env.DIRECT_UPI_VPA?.trim() || "";
  const directPayee =
    process.env.DIRECT_UPI_PAYEE_NAME?.trim() || "Sigma Public School";
  const amountInrStr = (order.amount_paise / 100).toFixed(2);
  const upiIntentUrl =
    isDirectUpi &&
    directVpa &&
    (order.payment_status === "created" || order.payment_status === "pending")
      ? `upi://pay?pa=${encodeURIComponent(directVpa)}&pn=${encodeURIComponent(
          directPayee
        )}&am=${amountInrStr}&cu=INR&tn=${encodeURIComponent(order.payment_reference)}`
      : null;

  const responsePayload = {
    paymentReference: order.payment_reference,
    academicSession: order.academic_session,
    applyingClass: order.applying_class,
    amountPaise: order.amount_paise,
    currency: order.currency,
    environment: order.payment_environment,
    status: order.payment_status,
    verificationType: order.verification_type,
    expiresAt: order.expires_at,
    paidAt: order.paid_at,
    verifiedAt: order.verified_at,
    applicationSubmitted: Boolean(order.admission_application_id),
    emailDeliveryStatus: outboxRow?.status ?? null,
    draftStatus: draftRow?.form_status ?? "form_purchased",
    isDirectUpi,
    utrReference: order.utr_reference || null,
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

    const existingCookieToken = readFormAccessToken(request);
    let alreadyValid = false;
    if (existingCookieToken) {
      const check = await verifyApplicationAccessToken(supabaseAdmin, {
        rawToken: existingCookieToken,
      });
      if (check.ok && check.paymentOrderId === order.id) {
        alreadyValid = true;
      }
    }

    const res = NextResponse.json({
      ...responsePayload,
      hasActiveSession: true,
    });

    if (!alreadyValid) {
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
