import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  issueApplicationAccessToken,
  setFormAccessCookie,
  verifyPayerMobileHash,
} from "@/lib/payments/access-token";
import { recordPaymentAudit } from "@/lib/payments/payment-service";
import { checkEnquiryRateLimit, extractTrustedClientIp } from "@/lib/rate-limit";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { verifyTurnstileToken } from "@/lib/turnstile";
import {
  isTrustedSameOriginRequest,
  readBoundedJsonBody,
} from "@/lib/validation/enquiry";

const resumeSchema = z
  .object({
    payment_reference: z
      .string()
      .trim()
      .regex(/^SPS-ADM-PAY-[A-F0-9]{12}$/, "Invalid payment reference format."),
    payer_mobile: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter the 10-digit mobile number used during form purchase."),
    turnstile_token: z.string().max(4096).optional().default(""),
  })
  .strict();

export async function POST(request: NextRequest) {
  if (!isTrustedSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request denied." }, { status: 403 });
  }

  const bodyResult = await readBoundedJsonBody(request, 4096);
  if (!bodyResult.ok) {
    return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = resumeSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid resume request." },
      { status: 400 }
    );
  }

  const rateCheck = await checkEnquiryRateLimit(request);
  if (rateCheck.unavailable) {
    return NextResponse.json({ error: "Rate limiter unavailable." }, { status: 503 });
  }
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Too many resume attempts. Please wait a few minutes." },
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
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: order } = await supabaseAdmin
    .from("admission_payment_orders")
    .select(
      "id, payment_reference, academic_session, applying_class, payment_status, admission_application_id, payer_mobile_hash"
    )
    .eq("payment_reference", parsed.data.payment_reference)
    .maybeSingle();

  if (!order || order.payment_status !== "paid") {
    return NextResponse.json(
      { error: "No verified form purchase found for that reference." },
      { status: 404 }
    );
  }

  if (order.admission_application_id) {
    return NextResponse.json(
      { error: "This admission form has already been submitted." },
      { status: 409 }
    );
  }

  if (
    !order.payer_mobile_hash ||
    !verifyPayerMobileHash(
      order.payment_reference,
      parsed.data.payer_mobile,
      order.payer_mobile_hash
    )
  ) {
    await recordPaymentAudit(supabaseAdmin, {
      paymentOrderId: order.id,
      paymentReference: order.payment_reference,
      action: "CROSS_DEVICE_RESUME_DENIED",
      reason: "Parent mobile verification failed",
    });
    return NextResponse.json(
      { error: "Payment reference and mobile number do not match our records." },
      { status: 403 }
    );
  }

  // Rotate token (revoking previous token via upsert + fresh hash) and set HttpOnly cookie
  const issued = await issueApplicationAccessToken(supabaseAdmin, {
    paymentOrderId: order.id,
    academicSession: order.academic_session,
    applyingClass: order.applying_class,
  });
  if (!issued) {
    return NextResponse.json(
      { error: "Unable to issue form access session." },
      { status: 500 }
    );
  }

  await recordPaymentAudit(supabaseAdmin, {
    paymentOrderId: order.id,
    paymentReference: order.payment_reference,
    action: "CROSS_DEVICE_RESUME_ISSUED",
    reason: "Session resumed after mobile verification",
  });

  const res = NextResponse.json({
    ok: true,
    paymentReference: order.payment_reference,
    academicSession: order.academic_session,
    applyingClass: order.applying_class,
  });
  setFormAccessCookie(res, issued.rawToken, issued.expiresAt);
  return res;
}
