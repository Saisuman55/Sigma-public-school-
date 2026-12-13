import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSchoolSettings } from "@/lib/data";
import { hashPayerMobile, setCheckoutRefCookie } from "@/lib/payments/access-token";
import { normalizeParentEmail } from "@/lib/payments/entitlement-service";
import { recordPaymentAudit } from "@/lib/payments/payment-service";
import {
  createGatewayOrder,
  resolveActivePaymentRuntime,
} from "@/lib/payments/upi-gateway";
import { checkEnquiryRateLimit, extractTrustedClientIp } from "@/lib/rate-limit";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { ALLOWED_CLASSES } from "@/lib/types";
import {
  isTrustedSameOriginRequest,
  readBoundedJsonBody,
} from "@/lib/validation/enquiry";

const createPaymentSchema = z
  .object({
    applying_class: z.enum(ALLOWED_CLASSES, {
      message: "Applying class must be between Pre-Nursery and Class X.",
    }),
    academic_session: z.string().trim().min(4).max(20).optional(),
    parent_email: z
      .string()
      .trim()
      .email("Please enter a valid parent email address.")
      .max(254),
    payer_mobile: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit parent mobile number.")
      .optional(),
    idempotency_key: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_-]{16,128}$/)
      .optional(),
    turnstile_token: z.string().max(4096).optional().default(""),
  })
  .strict();

function generateOpaquePaymentReference(): string {
  const token = randomBytes(6).toString("hex").toUpperCase();
  return `SPS-ADM-PAY-${token}`;
}

export async function POST(request: NextRequest) {
  if (!isTrustedSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin payment initiation is not permitted." },
      { status: 403 }
    );
  }

  const settings = await getSchoolSettings();
  if (settings.admissions_open === false) {
    return NextResponse.json(
      {
        error:
          settings.admissions_closed_message ||
          "Online admissions are currently closed.",
      },
      { status: 403 }
    );
  }

  const bodyResult = await readBoundedJsonBody(request, 8 * 1024);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const parsed = createPaymentSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payment request." },
      { status: 400 }
    );
  }

  const rateCheck = await checkEnquiryRateLimit(request);
  if (rateCheck.unavailable) {
    return NextResponse.json(
      { error: "Rate-limiting service unavailable. Please try again shortly." },
      { status: 503 }
    );
  }
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Too many payment attempts. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const turnstileResult = await verifyTurnstileToken({
    token: parsed.data.turnstile_token,
    remoteIp: extractTrustedClientIp(request),
  });
  if (!turnstileResult.ok) {
    return NextResponse.json(
      { error: turnstileResult.error || "Human verification failed." },
      { status: 400 }
    );
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Payment database unavailable." },
      { status: 503 }
    );
  }

  // Server-authoritative fee calculation (never accept amount from browser)
  const envFee = Number.parseInt(
    process.env.ADMISSION_APPLICATION_FEE_PAISE?.trim() || "",
    10
  );
  const amountPaise =
    typeof settings.admission_fee_paise === "number" &&
    settings.admission_fee_paise > 0
      ? settings.admission_fee_paise
      : Number.isFinite(envFee) && envFee > 0
        ? envFee
        : 10000;

  const session =
    parsed.data.academic_session ||
    settings.active_academic_session ||
    "2027-28";

  // Idempotent lookup if client retries
  if (parsed.data.idempotency_key) {
    const { data: existing } = await supabaseAdmin
      .from("admission_payment_orders")
      .select(
        "payment_reference, payment_url, amount_paise, payment_environment, payment_status, expires_at"
      )
      .eq("idempotency_key", parsed.data.idempotency_key)
      .maybeSingle();

    if (existing && existing.payment_url) {
      const res = NextResponse.json(
        {
          paymentReference: existing.payment_reference,
          paymentUrl: existing.payment_url,
          amountPaise: existing.amount_paise,
          environment: existing.payment_environment,
          status: existing.payment_status,
          expiresAt: existing.expires_at,
        },
        { status: 200 }
      );
      setCheckoutRefCookie(res, existing.payment_reference);
      return res;
    }
  }

  const runtime = resolveActivePaymentRuntime();
  if (!runtime.ready) {
    return NextResponse.json(
      {
        error:
          runtime.error ||
          "Online payment collection is not configured or live mode is disabled.",
      },
      { status: 503 }
    );
  }

  const paymentReference = generateOpaquePaymentReference();
  const payerMobileHash = parsed.data.payer_mobile
    ? hashPayerMobile(paymentReference, parsed.data.payer_mobile)
    : "";
  const siteOrigin = (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || request.nextUrl.origin
  ).replace(/\/+$/, "");
  const redirectUrl = `${siteOrigin}/admissions/payment/return?ref=${encodeURIComponent(
    paymentReference
  )}`;

  const { data: createdOrder, error: insertErr } = await supabaseAdmin
    .from("admission_payment_orders")
    .insert({
      payment_reference: paymentReference,
      idempotency_key: parsed.data.idempotency_key || null,
      academic_session: session,
      applying_class: parsed.data.applying_class,
      amount_paise: amountPaise,
      currency: "INR",
      gateway_provider: runtime.provider,
      gateway_client_order_id: paymentReference,
      payment_environment: runtime.environment,
      payment_method:
        runtime.provider === "direct_upi" ? "direct_upi" : "upi_generic",
      payment_status: "created",
      verification_type: "PENDING",
      payer_mobile_hash: payerMobileHash,
      parent_email: parsed.data.parent_email,
      parent_email_normalized: normalizeParentEmail(parsed.data.parent_email),
    })
    .select("id")
    .single();

  if (insertErr || !createdOrder) {
    console.error("[payments/create] insert_failed", { code: insertErr?.code });
    return NextResponse.json(
      { error: "Unable to create payment intent." },
      { status: 500 }
    );
  }

  await recordPaymentAudit(supabaseAdmin, {
    paymentOrderId: createdOrder.id,
    paymentReference,
    action: "PAYMENT_INTENT_CREATED",
    newStatus: "created",
    reason: `Fee intent created for ${parsed.data.applying_class} (${session})`,
    metadata: {
      amount_paise: amountPaise,
      environment: runtime.environment,
      provider: runtime.provider,
    },
  });

  const gatewayRes = await createGatewayOrder({
    amountPaise,
    clientOrderId: paymentReference,
    redirectUrl,
    note: `Admission Fee ${session}`,
  });

  if (!gatewayRes.ok) {
    await supabaseAdmin
      .from("admission_payment_orders")
      .update({
        payment_status: "failed",
        last_gateway_status: gatewayRes.error,
        last_gateway_sync_at: new Date().toISOString(),
      })
      .eq("id", createdOrder.id);

    await recordPaymentAudit(supabaseAdmin, {
      paymentOrderId: createdOrder.id,
      paymentReference,
      action: "GATEWAY_ORDER_FAILED",
      oldStatus: "created",
      newStatus: "failed",
      reason: gatewayRes.error,
    });

    return NextResponse.json(
      { error: gatewayRes.error },
      { status: gatewayRes.status }
    );
  }

  const nowIso = new Date().toISOString();
  await supabaseAdmin
    .from("admission_payment_orders")
    .update({
      gateway_order_id: gatewayRes.data.order_id,
      payment_url: gatewayRes.data.payment_url,
      payment_status: "pending",
      last_gateway_status: gatewayRes.data.status,
      last_gateway_sync_at: nowIso,
      expires_at: gatewayRes.data.expires_at,
    })
    .eq("id", createdOrder.id);

  await recordPaymentAudit(supabaseAdmin, {
    paymentOrderId: createdOrder.id,
    paymentReference,
    action: "GATEWAY_ORDER_CREATED",
    oldStatus: "created",
    newStatus: "pending",
    metadata: {
      gateway_order_id: gatewayRes.data.order_id,
      environment: gatewayRes.data.environment,
    },
  });

  const res = NextResponse.json(
    {
      paymentReference,
      paymentUrl: gatewayRes.data.payment_url,
      amountPaise,
      environment: gatewayRes.data.environment,
      status: "pending",
      expiresAt: gatewayRes.data.expires_at,
    },
    { status: 201 }
  );
  setCheckoutRefCookie(res, paymentReference);
  return res;
}
