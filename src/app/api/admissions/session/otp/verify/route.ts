import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSchoolSettings } from "@/lib/data";
import {
  issueApplicationAccessToken,
  issueIndependentAdmissionSession,
  setFormAccessCookie,
} from "@/lib/payments/access-token";
import { ALLOWED_CLASSES } from "@/lib/types";
import {
  normalizeParentEmail,
  verifyEmailOtpHash,
} from "@/lib/payments/entitlement-service";
import { recordPaymentAudit } from "@/lib/payments/payment-service";
import { checkEnquiryRateLimit } from "@/lib/rate-limit";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import {
  isTrustedSameOriginRequest,
  readBoundedJsonBody,
} from "@/lib/validation/enquiry";

const otpVerifySchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address.").max(254),
    otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit verification code."),
    academic_session: z.string().trim().min(4).max(20).optional(),
    applying_class: z.enum(ALLOWED_CLASSES).optional(),
    purpose: z
      .enum(["START_APPLICATION", "CHECK_EXISTING_PURCHASE", "RESUME_FORM_ACCESS"])
      .optional()
      .default("START_APPLICATION"),
  })
  .strict();

export async function POST(request: NextRequest) {
  if (!isTrustedSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request denied." }, { status: 403 });
  }

  const bodyResult = await readBoundedJsonBody(request, 2048);
  if (!bodyResult.ok) {
    return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = otpVerifySchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid verification code." },
      { status: 400 }
    );
  }

  const rateCheck = await checkEnquiryRateLimit(request);
  if (rateCheck.unavailable) {
    return NextResponse.json({ error: "Rate limiter unavailable." }, { status: 503 });
  }
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait a few minutes." },
      { status: 429 }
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

  const { data: otpRow } = await supabaseAdmin
    .from("admission_email_otps")
    .select("*")
    .eq("email_normalized", emailNorm)
    .eq("academic_session", session)
    .is("consumed_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!otpRow || new Date(otpRow.expires_at).getTime() <= Date.now()) {
    return NextResponse.json(
      { error: "Verification code expired or not found. Please request a new code." },
      { status: 400 }
    );
  }

  if (otpRow.attempts >= otpRow.max_attempts) {
    return NextResponse.json(
      { error: "Maximum verification attempts exceeded. Request a new code." },
      { status: 429 }
    );
  }

  if (!verifyEmailOtpHash(emailNorm, parsed.data.otp, otpRow.otp_hash)) {
    await supabaseAdmin
      .from("admission_email_otps")
      .update({ attempts: otpRow.attempts + 1 })
      .eq("id", otpRow.id);
    return NextResponse.json(
      { error: "Incorrect 6-digit verification code." },
      { status: 401 }
    );
  }

  await supabaseAdmin
    .from("admission_email_otps")
    .update({ consumed_at: new Date().toISOString() })
    .eq("id", otpRow.id);

  // Check for existing orders for this email & session
  const { data: orders } = await supabaseAdmin
    .from("admission_payment_orders")
    .select(
      "id, payment_reference, academic_session, applying_class, amount_paise, payment_status, admission_application_id"
    )
    .eq("parent_email_normalized", emailNorm)
    .eq("academic_session", session)
    .order("created_at", { ascending: false });

  const paidOrder = (orders ?? []).find((o) => o.payment_status === "paid");

  if (!paidOrder) {
    const pendingOrder = (orders ?? []).find(
      (o) =>
        o.payment_status === "pending" ||
        o.payment_status === "under_review" ||
        o.payment_status === "manual_verification_required"
    );
    if (pendingOrder && parsed.data.purpose === "CHECK_EXISTING_PURCHASE") {
      return NextResponse.json({
        state: "pending",
        paymentReference: pendingOrder.payment_reference,
      });
    }
    if (parsed.data.purpose === "CHECK_EXISTING_PURCHASE" && !parsed.data.applying_class) {
      return NextResponse.json({ state: "none" });
    }

    // Issue or resume independent no-payment admission session
    const chosenClass = parsed.data.applying_class || "Nursery";
    const sess = await issueIndependentAdmissionSession(supabaseAdmin, {
      academicSession: session,
      applyingClass: chosenClass,
      parentEmail: parsed.data.email,
    });
    if (!sess) {
      return NextResponse.json(
        { error: "Unable to start admission session." },
        { status: 500 }
      );
    }

    const res = NextResponse.json({
      state: "active",
      admissionSessionId: sess.sessionId,
      academicSession: session,
      applyingClass: chosenClass,
      draftStatus: "draft",
    });
    setFormAccessCookie(res, sess.rawToken, sess.expiresAt);
    return res;
  }

  // If application is already submitted, never allow another submission or charge
  if (paidOrder.admission_application_id) {
    const { data: appRow } = await supabaseAdmin
      .from("admission_applications")
      .select("reference_no, student_name, applying_class, form_status, physical_verification_status")
      .eq("id", paidOrder.admission_application_id)
      .maybeSingle();

    return NextResponse.json({
      state: "submitted",
      paymentReference: paidOrder.payment_reference,
      academicSession: paidOrder.academic_session,
      applyingClass: paidOrder.applying_class,
      applicationReference: appRow?.reference_no ?? "",
      studentName: appRow?.student_name ?? "",
      physicalVerificationStatus: appRow?.physical_verification_status ?? "pending",
    });
  }

  // Active paid entitlement -> rotate/issue HttpOnly session cookie
  const issued = await issueApplicationAccessToken(supabaseAdmin, {
    paymentOrderId: paidOrder.id,
    academicSession: paidOrder.academic_session,
    applyingClass: paidOrder.applying_class,
  });

  if (!issued) {
    return NextResponse.json(
      { error: "Unable to unlock form session." },
      { status: 500 }
    );
  }

  const { data: draft } = await supabaseAdmin
    .from("admission_form_drafts")
    .select("form_status")
    .eq("payment_order_id", paidOrder.id)
    .maybeSingle();

  await recordPaymentAudit(supabaseAdmin, {
    paymentOrderId: paidOrder.id,
    paymentReference: paidOrder.payment_reference,
    action: "EMAIL_OTP_SESSION_RESUMED",
    reason: "Parent verified email OTP to resume purchased admission form",
  });

  const res = NextResponse.json({
    state: "active",
    paymentReference: paidOrder.payment_reference,
    academicSession: paidOrder.academic_session,
    applyingClass: paidOrder.applying_class,
    amountPaise: paidOrder.amount_paise,
    draftStatus: draft?.form_status ?? "form_purchased",
  });
  setFormAccessCookie(res, issued.rawToken, issued.expiresAt);
  return res;
}
