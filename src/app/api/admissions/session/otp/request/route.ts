import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSchoolSettings } from "@/lib/data";
import { deliverEmail, escapeHtml } from "@/lib/enquiry-email";
import {
  generateNumericOtp,
  hashEmailOtp,
  normalizeParentEmail,
} from "@/lib/payments/entitlement-service";
import { checkEnquiryRateLimit, extractTrustedClientIp } from "@/lib/rate-limit";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { verifyTurnstileToken } from "@/lib/turnstile";
import {
  isTrustedSameOriginRequest,
  readBoundedJsonBody,
} from "@/lib/validation/enquiry";

const otpRequestSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address.").max(254),
    academic_session: z.string().trim().min(4).max(20).optional(),
    purpose: z
      .enum(["START_APPLICATION", "CHECK_EXISTING_PURCHASE", "RESUME_FORM_ACCESS"])
      .optional()
      .default("START_APPLICATION"),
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

  const parsed = otpRequestSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid email request." },
      { status: 400 }
    );
  }

  const rateCheck = await checkEnquiryRateLimit(request);
  if (rateCheck.unavailable) {
    return NextResponse.json({ error: "Rate limiter unavailable." }, { status: 503 });
  }
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Too many verification requests. Please wait a few minutes." },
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
    return NextResponse.json({ error: "Service unavailable." }, { status: 503 });
  }

  const settings = await getSchoolSettings();
  const session =
    parsed.data.academic_session ||
    settings.active_academic_session ||
    "2027-28";
  const emailNorm = normalizeParentEmail(parsed.data.email);

  // Always return generic response to prevent enumerating other parents' emails
  const genericResponse = NextResponse.json({
    ok: true,
    message:
      "A 6-digit verification code has been sent to your email address.",
  });

  if (parsed.data.purpose === "CHECK_EXISTING_PURCHASE") {
    const { data: orders } = await supabaseAdmin
      .from("admission_payment_orders")
      .select("id, payment_status")
      .eq("parent_email_normalized", emailNorm)
      .eq("academic_session", session)
      .in("payment_status", ["paid", "pending", "under_review", "manual_verification_required"])
      .limit(1);

    if (!orders || orders.length === 0) {
      return genericResponse;
    }
  }

  const otp = generateNumericOtp();
  const otpHash = hashEmailOtp(emailNorm, otp);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  const dbPurpose =
    parsed.data.purpose === "START_APPLICATION"
      ? "RESUME_FORM_ACCESS"
      : parsed.data.purpose;

  const { error: otpInsertErr } = await supabaseAdmin
    .from("admission_email_otps")
    .insert({
      email_normalized: emailNorm,
      academic_session: session,
      otp_hash: otpHash,
      purpose: dbPurpose,
      expires_at: expiresAt,
    });

  if (otpInsertErr) {
    console.error("[admissions/otp/request] insert_failed", {
      code: otpInsertErr.code,
      message: otpInsertErr.message,
    });
    return NextResponse.json(
      { error: "Unable to issue verification code right now. Please try again." },
      { status: 500 }
    );
  }

  await deliverEmail({
    to: parsed.data.email,
    subject: "Sigma Public School – Admission Form Verification Code",
    text: `Your 6-digit verification code to access your Sigma Public School Online Admission Form (${session}) is: ${otp}\n\nThis code expires in 10 minutes. Do not share it with anyone.`,
    html: `<p>Your 6-digit verification code to access your Sigma Public School Online Admission Form (${escapeHtml(session)}) is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px;color:#102B52;">${otp}</p><p>This code expires in 10 minutes. Do not share it with anyone.</p>`,
    messageId: `<otp-${Date.now()}@sigmapublicschool.local>`,
  });

  return genericResponse;
}
