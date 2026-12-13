import "server-only";
import {
  escapeHtml,
  isValidEmailAddress,
  resolveAdminEmail,
  sanitizeEmailHeader,
} from "./enquiry-email";
import type { OutboxJobPayload } from "./email-outbox";
import type { ValidatedAdmissionApplication } from "./validation/admission-application";

/**
 * Builds durable email_outbox payloads for a new admission application.
 * Uses `__REFERENCE_NO__` placeholder so the PostgreSQL RPC injects the
 * atomically generated (or idempotently preserved) `SPS-ADM-YYYY-XXXXXX` ref.
 */
export async function buildAdmissionOutboxJobPayloads(
  app: ValidatedAdmissionApplication
): Promise<OutboxJobPayload[]> {
  const adminEmail = await resolveAdminEmail();
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://localhost:3000"
  ).replace(/\/+$/, "");

  const parentContactName =
    app.father_name || app.mother_name || app.guardian_name || "Parent/Guardian";
  const rows: OutboxJobPayload[] = [];

  if (adminEmail && isValidEmailAddress(adminEmail)) {
    const subject = `[Admission Application] __REFERENCE_NO__ — ${sanitizeEmailHeader(
      app.student_name
    )} (${app.applying_class})`;

    const textBody = [
      "SIGMA PUBLIC SCHOOL, KHORDHA — NEW ADMISSION APPLICATION",
      "------------------------------------------------------------",
      "Application Ref  : __REFERENCE_NO__",
      `Academic Session : ${app.academic_session}`,
      `Applying Class   : ${app.applying_class}`,
      `Student Name     : ${app.student_name}`,
      `Date of Birth    : ${app.date_of_birth}`,
      `Parent/Guardian  : ${parentContactName}`,
      `Primary Mobile   : +91 ${app.primary_mobile}`,
      `Parent Email     : ${app.email || "Not provided"}`,
      `City / PIN       : ${app.city}, ${app.state} - ${app.pin_code}`,
      app.applying_class === "Class X"
        ? "CBSE Rule 7.3    : PRINCIPAL ELIGIBILITY REVIEW REQUIRED (Class X)"
        : "",
      "",
      `Review in Admin CMS (MFA required): ${siteUrl}/admin/admissions`,
    ]
      .filter(Boolean)
      .join("\n");

    const htmlBody = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FAF8F4; border: 1px solid #B3AA96; border-radius: 10px; overflow: hidden;">
        <div style="background: #102B52; color: #FFFFFF; padding: 18px 22px; border-bottom: 3px solid #D9A441;">
          <p style="margin: 0; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #E8C57B; font-weight: 700;">Sigma Public School • Khordha, Odisha</p>
          <h1 style="margin: 6px 0 0; font-size: 18px;">New Admission Application Received</h1>
          <p style="margin: 4px 0 0; font-size: 12px; color: #E2E8F0;">Ref: <strong>__REFERENCE_NO__</strong> • Session ${escapeHtml(app.academic_session)}</p>
        </div>
        <div style="padding: 20px 22px; color: #1E2A3A; font-size: 13px; line-height: 1.55;">
          <p style="margin: 0 0 12px;"><strong>Student:</strong> ${escapeHtml(app.student_name)} (${escapeHtml(app.applying_class)})</p>
          <p style="margin: 0 0 12px;"><strong>Parent / Guardian:</strong> ${escapeHtml(parentContactName)} • +91 ${escapeHtml(app.primary_mobile)}</p>
          <p style="margin: 0 0 12px;"><strong>Address:</strong> ${escapeHtml(app.city)}, ${escapeHtml(app.state)} - ${escapeHtml(app.pin_code)}</p>
          ${
            app.applying_class === "Class X"
              ? `<p style="margin: 12px 0; padding: 10px 12px; background: #FEF3C7; border-left: 3px solid #D97706; color: #92400E; font-weight: 600;">CBSE Rule 7.3 Notice: Manual Principal-level eligibility review required for Class X.</p>`
              : ""
          }
          <p style="margin: 16px 0 0;">
            <a href="${siteUrl}/admin/admissions" style="display: inline-block; background: #102B52; color: #FFFFFF; padding: 10px 16px; border-radius: 8px; text-decoration: none; font-weight: 700;">Open Admissions Review (MFA)</a>
          </p>
        </div>
      </div>
    `;

    rows.push({
      email_kind: "ADMIN_NOTIFICATION",
      recipient_email: adminEmail,
      subject,
      text_body: textBody,
      html_body: htmlBody,
    });
  }

  if (app.email && isValidEmailAddress(app.email)) {
    const parentEmail = sanitizeEmailHeader(app.email);
    const subject = `Admission Application Received (__REFERENCE_NO__) — Sigma Public School, Khordha`;

    const textBody = [
      `Dear ${parentContactName},`,
      "",
      `Thank you for submitting the Admission Application for ${app.student_name} (${app.applying_class}, Session ${app.academic_session}) at Sigma Public School, Khordha.`,
      "",
      "Application Reference No: __REFERENCE_NO__",
      "",
      "Next Steps:",
      "1. Save or print your application form with Reference No. __REFERENCE_NO__.",
      "2. Visit the School Office (T.L.C. Road, B.D.A. Colony, Khordha) with original documents for verification.",
      "3. Under RTE Act, 2009 (Section 13), Pre-Primary & Elementary admissions have no capitation fee or screening procedure.",
      app.applying_class === "Class X"
        ? "4. Note (CBSE Rule 7.3): Class X admission is subject to manual Principal-level eligibility review and CBSE Regional Office approval."
        : "",
      "",
      "Warm regards,",
      "Admissions Office — Sigma Public School, Khordha",
    ]
      .filter(Boolean)
      .join("\n");

    const htmlBody = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #FAF8F4; border: 1px solid #B3AA96; border-radius: 10px; overflow: hidden;">
        <div style="background: #102B52; color: #FFFFFF; padding: 18px 22px; border-bottom: 3px solid #D9A441;">
          <p style="margin: 0; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #E8C57B; font-weight: 700;">Sigma Public School • Khordha, Odisha</p>
          <h1 style="margin: 6px 0 0; font-size: 18px;">Admission Application Confirmation</h1>
        </div>
        <div style="padding: 20px 22px; color: #1E2A3A; font-size: 14px; line-height: 1.6;">
          <p style="margin: 0 0 12px;">Dear <strong>${escapeHtml(parentContactName)}</strong>,</p>
          <p style="margin: 0 0 12px;">Your admission application for <strong>${escapeHtml(app.student_name)}</strong> (<strong>${escapeHtml(app.applying_class)}</strong>, Session ${escapeHtml(app.academic_session)}) has been recorded.</p>
          <div style="background: #EFECE4; border: 1px solid #B3AA96; border-radius: 8px; padding: 12px 16px; margin: 14px 0;">
            <div style="font-size: 11px; text-transform: uppercase; color: #4A586E; font-weight: 700;">Application Reference Number</div>
            <div style="font-family: monospace; font-size: 18px; font-weight: 700; color: #102B52; margin-top: 2px;">__REFERENCE_NO__</div>
          </div>
          <p style="margin: 12px 0 0; font-size: 13px; color: #2B384A;">Please bring this Reference Number along with original documents (Birth Certificate / Transfer Certificate as applicable) to the School Office for in-person verification.</p>
          <p style="margin: 12px 0 0; font-size: 12px; color: #4A586E;"><em>Note:</em> In accordance with RTE Act, 2009 Section 13, no capitation fee or screening procedure is conducted. This website does not process online fee payments.</p>
        </div>
      </div>
    `;

    rows.push({
      email_kind: "PARENT_CONFIRMATION",
      recipient_email: parentEmail,
      subject,
      text_body: textBody,
      html_body: htmlBody,
    });
  }

  return rows;
}
