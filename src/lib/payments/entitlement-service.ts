import "server-only";
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MANDATORY_FORM_PURCHASE_DISCLAIMER } from "@/lib/admissions/document-security";
import { processEmailOutboxBatch } from "@/lib/email-outbox";
import {
  escapeHtml,
  isValidEmailAddress,
  sanitizeEmailHeader,
} from "@/lib/enquiry-email";

export function normalizeParentEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function generateNumericOtp(): string {
  return String(randomInt(100000, 1000000));
}

export function hashEmailOtp(emailNormalized: string, otp: string): string {
  return createHash("sha256")
    .update(`${emailNormalized}:${otp.trim()}`, "utf8")
    .digest("hex");
}

export function verifyEmailOtpHash(
  emailNormalized: string,
  otp: string,
  expectedHash: string
): boolean {
  if (!/^\d{6}$/.test(otp.trim()) || !expectedHash) return false;
  const actual = hashEmailOtp(emailNormalized, otp);
  if (actual.length !== expectedHash.length) return false;
  return timingSafeEqual(
    Buffer.from(actual, "hex"),
    Buffer.from(expectedHash, "hex")
  );
}

export function buildPaymentConfirmedEmailContent(params: {
  academicSession: string;
  amountPaise: number;
  paymentReference: string;
  verifiedAtIso: string;
  parentEmail: string;
  siteUrl: string;
}): { subject: string; textBody: string; htmlBody: string } {
  const amountInr = Math.round(params.amountPaise / 100);
  const subject = `Sigma Public School – Admission Form Payment Successful (₹${amountInr})`;
  const formattedDate = new Date(params.verifiedAtIso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
  });
  const resumeUrl = `${params.siteUrl.replace(/\/+$/, "")}/admissions/apply`;

  const textBody = [
    `Dear Parent/Guardian,`,
    ``,
    `Thank you for purchasing the Sigma Public School Online Admission Form for the selected academic session.`,
    ``,
    `We have successfully verified your payment.`,
    ``,
    `Payment Details`,
    `- School: Sigma Public School, Khordha`,
    `- Academic Session: ${params.academicSession}`,
    `- Item: Admission Form Fee`,
    `- Amount Paid: ₹${amountInr}`,
    `- Payment Status: Successful`,
    `- Payment Reference: ${params.paymentReference}`,
    `- Transaction Date: ${formattedDate}`,
    `- Parent Email: ${params.parentEmail}`,
    ``,
    `Your admission form is now available.`,
    ``,
    `You do not need to complete the form immediately.`,
    `You can open the secure link below whenever you are ready to fill in your admission application:`,
    `${resumeUrl}`,
    ``,
    `If you close your browser or want to complete the form later, use this link and verify your registered email address to securely resume your application without paying again.`,
    ``,
    `Important information:`,
    MANDATORY_FORM_PURCHASE_DISCLAIMER,
    ``,
    `Regards,`,
    `Sigma Public School`,
    `Khordha, Odisha`,
  ].join("\n");

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; color: #102B52; max-width: 620px; margin: 0 auto; border: 1px solid #DBD5C9; border-radius: 12px; overflow: hidden;">
      <div style="background: #102B52; color: #FFFFFF; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 18px;">Sigma Public School, Khordha</h2>
        <p style="margin: 4px 0 0; color: #E8C57B; font-size: 13px;">Admission Form Payment Successful (₹${amountInr})</p>
      </div>
      <div style="padding: 24px; background: #FAF8F4; font-size: 14px; line-height: 1.6;">
        <p>Dear Parent/Guardian,</p>
        <p>Thank you for purchasing the Sigma Public School Online Admission Form for the selected academic session. We have successfully verified your payment.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; background: #FFFFFF; border: 1px solid #DBD5C9;">
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>School</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;">Sigma Public School, Khordha</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Academic Session</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;">${escapeHtml(params.academicSession)}</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Item</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;">Admission Form Fee</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Amount Paid</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;">₹${amountInr}</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Payment Status</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4; color: #047857;"><strong>Successful</strong></td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Payment Reference</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4; font-family: monospace;">${escapeHtml(params.paymentReference)}</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Transaction Date</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;">${escapeHtml(formattedDate)}</td></tr>
          <tr><td style="padding: 8px 12px;"><strong>Parent Email</strong></td><td style="padding: 8px 12px;">${escapeHtml(params.parentEmail)}</td></tr>
        </table>
        <p><strong>Your admission form is now available.</strong> You do not need to complete the form immediately.</p>
        <p style="margin: 20px 0;">
          <a href="${escapeHtml(resumeUrl)}" style="display: inline-block; background: #102B52; color: #FFFFFF; text-decoration: none; font-weight: bold; padding: 12px 20px; border-radius: 8px;">Continue / Complete Admission Form</a>
        </p>
        <p style="font-size: 12px; color: #475569;">If you close your browser or want to complete the form later, open the link above and verify your registered email address to securely resume your application without paying again.</p>
        <div style="margin-top: 16px; padding: 12px; background: #EFECE4; border-left: 4px solid #D9A441; font-size: 12px;">
          <strong>Important information:</strong> ${escapeHtml(MANDATORY_FORM_PURCHASE_DISCLAIMER)}
        </div>
        <p style="margin-top: 20px;">Regards,<br/><strong>Sigma Public School</strong><br/>Khordha, Odisha</p>
      </div>
    </div>
  `;

  return { subject, textBody, htmlBody };
}

/**
 * Creates/updates the persistent form-purchase entitlement and idempotently queues
 * ADMISSION_FORM_PAYMENT_CONFIRMED into email_outbox. Email failure never
 * invalidates payment verification or the form entitlement.
 */
export async function activateFormEntitlementAndQueueEmail(
  supabaseAdmin: SupabaseClient,
  order: {
    id: string;
    payment_reference: string;
    academic_session: string;
    applying_class: string;
    amount_paise: number;
    parent_email?: string;
    parent_email_normalized?: string;
    admission_application_id?: string | null;
  },
  verifiedAtIso: string,
  siteUrl?: string
): Promise<void> {
  // 1. Ensure draft shell exists
  const { data: draft } = await supabaseAdmin
    .from("admission_form_drafts")
    .upsert(
      {
        payment_order_id: order.id,
        academic_session: order.academic_session,
        applying_class: order.applying_class,
        form_status: order.admission_application_id ? "submitted" : "form_purchased",
      },
      { onConflict: "payment_order_id", ignoreDuplicates: true }
    )
    .select("id")
    .maybeSingle();

  let draftId = draft?.id ?? null;
  if (!draftId) {
    const { data: existingDraft } = await supabaseAdmin
      .from("admission_form_drafts")
      .select("id")
      .eq("payment_order_id", order.id)
      .maybeSingle();
    draftId = existingDraft?.id ?? null;
  }

  // 2. Create or update persistent entitlement
  const rawEmail = sanitizeEmailHeader(order.parent_email || "");
  const normEmail =
    order.parent_email_normalized || normalizeParentEmail(rawEmail);

  await supabaseAdmin.from("admission_form_entitlements").upsert(
    {
      payment_order_id: order.id,
      academic_session: order.academic_session,
      parent_email: rawEmail,
      parent_email_normalized: normEmail,
      payment_status: "payment_verified",
      payment_verified_at: verifiedAtIso,
      form_access_status: order.admission_application_id ? "submitted" : "active",
      form_draft_id: draftId,
      application_id: order.admission_application_id ?? null,
    },
    { onConflict: "payment_order_id" }
  );

  // 3. Queue idempotent payment confirmation email in email_outbox
  if (rawEmail && isValidEmailAddress(rawEmail)) {
    const resolvedSiteUrl =
      siteUrl ||
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      "https://sigmaschoolkhordha.com";

    const { subject, textBody, htmlBody } = buildPaymentConfirmedEmailContent({
      academicSession: order.academic_session,
      amountPaise: order.amount_paise,
      paymentReference: order.payment_reference,
      verifiedAtIso,
      parentEmail: rawEmail,
      siteUrl: resolvedSiteUrl,
    });

    // Partial unique index on (payment_order_id, email_kind) prevents duplicates
    const { data: existingEmail } = await supabaseAdmin
      .from("email_outbox")
      .select("id")
      .eq("payment_order_id", order.id)
      .eq("email_kind", "ADMISSION_FORM_PAYMENT_CONFIRMED")
      .maybeSingle();

    if (!existingEmail) {
      await supabaseAdmin.from("email_outbox").insert({
        payment_order_id: order.id,
        email_kind: "ADMISSION_FORM_PAYMENT_CONFIRMED",
        recipient_email: rawEmail,
        subject,
        text_body: textBody,
        html_body: htmlBody,
        status: "PENDING",
      });
    }

    try {
      await processEmailOutboxBatch("payment-confirmed", 5);
    } catch (err) {
      console.error("[entitlement] outbox_trigger_failed", {
        paymentReference: order.payment_reference,
        message: err instanceof Error ? err.message : "unknown",
      });
    }
  }
}
