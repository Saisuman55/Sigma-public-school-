import "server-only";
import {
  MANDATORY_FORM_PURCHASE_DISCLAIMER,
  PHYSICAL_VERIFICATION_PENDING_NOTICE,
} from "./admissions/document-security";
import type { OutboxJobPayload } from "./email-outbox";
import {
  escapeHtml,
  isValidEmailAddress,
  resolveAdminEmail,
  sanitizeEmailHeader,
} from "./enquiry-email";
import type { ValidatedAdmissionApplication } from "./validation/admission-application";

export interface AdmissionEmailContext {
  fallbackParentEmail?: string;
  paymentReference?: string;
  uploadedDocuments?: { label: string; fileName: string }[];
}

/**
 * Builds durable email_outbox payloads for a submitted admission application.
 * Uses `__REFERENCE_NO__` placeholder so the PostgreSQL RPC injects the
 * atomically generated (or idempotently preserved) `SPS-ADM-YYYY-XXXXXX` ref.
 */
export async function buildAdmissionOutboxJobPayloads(
  app: ValidatedAdmissionApplication,
  context: AdmissionEmailContext = {}
): Promise<OutboxJobPayload[]> {
  const adminEmail = await resolveAdminEmail();
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://sigmaschoolkhordha.com"
  ).replace(/\/+$/, "");

  const parentContactName =
    app.father_name || app.mother_name || app.guardian_name || "Parent/Guardian";
  const effectiveParentEmail = sanitizeEmailHeader(
    app.email || context.fallbackParentEmail || ""
  );
  const paymentRef = context.paymentReference?.trim() || "";
  const uploadedDocs = context.uploadedDocuments ?? [];
  const rows: OutboxJobPayload[] = [];

  if (adminEmail && isValidEmailAddress(adminEmail)) {
    const subject = `[Admission Form Submitted] __REFERENCE_NO__ — ${sanitizeEmailHeader(
      app.student_name
    )} (${app.applying_class})`;

    const docLines =
      uploadedDocs.length > 0
        ? uploadedDocs.map((d) => `  - ${d.label}: ${d.fileName}`).join("\n")
        : "  - No digital copies attached (check Admin Portal)";

    const textBody = [
      "SIGMA PUBLIC SCHOOL, KHORDHA — ADMISSION FORM SUBMITTED",
      "------------------------------------------------------------",
      "Application Ref   : __REFERENCE_NO__",
      paymentRef ? `Form Purchase Ref : ${paymentRef}` : "",
      `Academic Session  : ${app.academic_session}`,
      `Applying Class    : ${app.applying_class}`,
      `Student Name      : ${app.student_name}`,
      `Date of Birth     : ${app.date_of_birth}`,
      `Parent / Guardian : ${parentContactName}`,
      `Primary Mobile    : +91 ${app.primary_mobile}`,
      `Parent Email      : ${effectiveParentEmail || "Not provided"}`,
      `City / PIN        : ${app.city}, ${app.state} - ${app.pin_code}`,
      `Verification      : Physical Verification Pending`,
      `Admission Decision: Not Decided (Pending School Review)`,
      app.applying_class === "Class X"
        ? "CBSE Rule 7.3     : PRINCIPAL ELIGIBILITY REVIEW REQUIRED (Class X)"
        : "",
      "",
      "Uploaded Digital Copies:",
      docLines,
      "",
      `Review in Admin Portal (MFA required): ${siteUrl}/admin/admissions`,
    ]
      .filter(Boolean)
      .join("\n");

    const docsHtmlRows =
      uploadedDocs.length > 0
        ? uploadedDocs
            .map(
              (d) =>
                `<tr><td style="padding: 6px 10px; border-bottom: 1px solid #EFECE4;">${escapeHtml(d.label)}</td><td style="padding: 6px 10px; border-bottom: 1px solid #EFECE4; font-family: monospace; font-size: 12px;">${escapeHtml(d.fileName)}</td></tr>`
            )
            .join("")
        : `<tr><td colspan="2" style="padding: 8px 10px; color: #64748B;">No digital copies attached.</td></tr>`;

    const htmlBody = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 640px; margin: 0 auto; background: #FAF8F4; border: 1px solid #B3AA96; border-radius: 12px; overflow: hidden;">
        <div style="background: #102B52; color: #FFFFFF; padding: 20px 24px; border-bottom: 3px solid #D9A441;">
          <p style="margin: 0; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #E8C57B; font-weight: 700;">Sigma Public School • Khordha, Odisha</p>
          <h1 style="margin: 6px 0 0; font-size: 19px;">New Admission Form Submitted</h1>
          <p style="margin: 4px 0 0; font-size: 12px; color: #E2E8F0;">Application Ref: <strong>__REFERENCE_NO__</strong> • Session ${escapeHtml(app.academic_session)}</p>
        </div>
        <div style="padding: 22px 24px; color: #1E2A3A; font-size: 13px; line-height: 1.6;">
          <table style="width: 100%; border-collapse: collapse; background: #FFFFFF; border: 1px solid #DBD5C9; margin-bottom: 16px;">
            <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Application Ref</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4; font-family: monospace; font-weight: 700;">__REFERENCE_NO__</td></tr>
            ${paymentRef ? `<tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Form Purchase Ref</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4; font-family: monospace;">${escapeHtml(paymentRef)}</td></tr>` : ""}
            <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Student Name</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;">${escapeHtml(app.student_name)} (${escapeHtml(app.applying_class)})</td></tr>
            <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Date of Birth</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;">${escapeHtml(app.date_of_birth)}</td></tr>
            <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Parent / Guardian</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;">${escapeHtml(parentContactName)} • +91 ${escapeHtml(app.primary_mobile)}</td></tr>
            <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Parent Email</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;">${escapeHtml(effectiveParentEmail || "Not provided")}</td></tr>
            <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Address</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;">${escapeHtml(app.city)}, ${escapeHtml(app.state)} - ${escapeHtml(app.pin_code)}</td></tr>
            <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Physical Verification</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4; color: #B45309; font-weight: 700;">Pending Original Verification</td></tr>
            <tr><td style="padding: 8px 12px;"><strong>Admission Decision</strong></td><td style="padding: 8px 12px; font-weight: 700;">Not Decided</td></tr>
          </table>

          <p style="margin: 0 0 6px; font-weight: 700; color: #102B52;">Uploaded Digital Document Copies:</p>
          <table style="width: 100%; border-collapse: collapse; background: #FFFFFF; border: 1px solid #DBD5C9; margin-bottom: 16px;">
            ${docsHtmlRows}
          </table>

          ${
            app.applying_class === "Class X"
              ? `<p style="margin: 12px 0; padding: 10px 12px; background: #FEF3C7; border-left: 3px solid #D97706; color: #92400E; font-weight: 600;">CBSE Rule 7.3 Notice: Manual Principal-level eligibility review required for Class X.</p>`
              : ""
          }
          <p style="margin: 18px 0 0;">
            <a href="${siteUrl}/admin/admissions" style="display: inline-block; background: #102B52; color: #FFFFFF; padding: 11px 18px; border-radius: 8px; text-decoration: none; font-weight: 700;">Open Admission Management (MFA)</a>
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

  if (effectiveParentEmail && isValidEmailAddress(effectiveParentEmail)) {
    const subject = `Thank You – Admission Form Submitted (__REFERENCE_NO__) | Sigma Public School, Khordha`;

    const docChecklistText =
      uploadedDocs.length > 0
        ? uploadedDocs
            .map((d) => `  - ${d.label} (Uploaded: ${d.fileName}) — Bring Original`)
            .join("\n")
        : "  - Please bring all original documents listed in your submitted form checklist.";

    const textBody = [
      `Dear ${parentContactName},`,
      "",
      `Thank you for completing and submitting the Online Admission Form for ${app.student_name} (${app.applying_class}, Session ${app.academic_session}) at Sigma Public School, Khordha.`,
      "",
      "Submission Summary",
      `- Application Reference No : __REFERENCE_NO__`,
      paymentRef ? `- Form Purchase Reference  : ${paymentRef}` : "",
      `- Student Name             : ${app.student_name}`,
      `- Class Applied For        : ${app.applying_class}`,
      `- Academic Session         : ${app.academic_session}`,
      `- Verification Status      : Physical Verification Pending`,
      "",
      "Next Steps — Original Document Verification:",
      PHYSICAL_VERIFICATION_PENDING_NOTICE,
      "",
      "Document Checklist (Bring Corresponding Originals to School Office):",
      docChecklistText,
      "",
      app.applying_class === "Class X"
        ? "CBSE Rule 7.3 Note: Class X admission is subject to manual Principal-level eligibility review and CBSE Regional Office approval."
        : "",
      "",
      "Important Information:",
      MANDATORY_FORM_PURCHASE_DISCLAIMER,
      "",
      "RTE Act, 2009 (Section 13) Notice: No school or person shall, while admitting a child, collect any capitation fee or subject the child or their parents/guardian to any screening procedure.",
      "",
      "Warm regards,",
      "Admissions Office",
      "Sigma Public School, Khordha, Odisha",
    ]
      .filter(Boolean)
      .join("\n");

    const docsChecklistHtml =
      uploadedDocs.length > 0
        ? uploadedDocs
            .map(
              (d) =>
                `<tr><td style="padding: 7px 10px; border-bottom: 1px solid #EFECE4;">${escapeHtml(d.label)}</td><td style="padding: 7px 10px; border-bottom: 1px solid #EFECE4; font-family: monospace; font-size: 12px;">${escapeHtml(d.fileName)}</td><td style="padding: 7px 10px; border-bottom: 1px solid #EFECE4; color: #B45309; font-weight: 600;">Bring Original</td></tr>`
            )
            .join("")
        : `<tr><td colspan="3" style="padding: 8px 10px; color: #475569;">Please bring all applicable original documents (Birth Certificate, TC, Photos, Address Proof) to the School Office.</td></tr>`;

    const htmlBody = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 640px; margin: 0 auto; background: #FAF8F4; border: 1px solid #B3AA96; border-radius: 12px; overflow: hidden;">
        <div style="background: #102B52; color: #FFFFFF; padding: 20px 24px; border-bottom: 3px solid #D9A441;">
          <p style="margin: 0; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #E8C57B; font-weight: 700;">Sigma Public School • Khordha, Odisha</p>
          <h1 style="margin: 6px 0 0; font-size: 19px;">Thank You — Admission Form Submitted</h1>
          <p style="margin: 4px 0 0; font-size: 12px; color: #E2E8F0;">Original Documents Verification Pending</p>
        </div>
        <div style="padding: 22px 24px; color: #1E2A3A; font-size: 14px; line-height: 1.6;">
          <p style="margin: 0 0 12px;">Dear <strong>${escapeHtml(parentContactName)}</strong>,</p>
          <p style="margin: 0 0 14px;">Thank you for completing and submitting the Online Admission Form for <strong>${escapeHtml(app.student_name)}</strong> (<strong>${escapeHtml(app.applying_class)}</strong>, Session ${escapeHtml(app.academic_session)}) at Sigma Public School, Khordha.</p>

          <table style="width: 100%; border-collapse: collapse; background: #FFFFFF; border: 1px solid #DBD5C9; margin: 14px 0; font-size: 13px;">
            <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Application Reference</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4; font-family: monospace; font-size: 15px; font-weight: 700; color: #102B52;">__REFERENCE_NO__</td></tr>
            ${paymentRef ? `<tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Form Purchase Ref</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4; font-family: monospace;">${escapeHtml(paymentRef)}</td></tr>` : ""}
            <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Student Name</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;">${escapeHtml(app.student_name)}</td></tr>
            <tr><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;"><strong>Class / Session</strong></td><td style="padding: 8px 12px; border-bottom: 1px solid #EFECE4;">${escapeHtml(app.applying_class)} (${escapeHtml(app.academic_session)})</td></tr>
            <tr><td style="padding: 8px 12px;"><strong>Verification Status</strong></td><td style="padding: 8px 12px; color: #B45309; font-weight: 700;">Physical Verification Pending</td></tr>
          </table>

          <div style="background: #EFECE4; border-left: 4px solid #102B52; padding: 12px 14px; margin: 14px 0; font-size: 13px;">
            <strong style="color: #102B52;">Next Step — Original Document Verification:</strong><br/>
            ${escapeHtml(PHYSICAL_VERIFICATION_PENDING_NOTICE)}
          </div>

          <p style="margin: 14px 0 6px; font-size: 13px; font-weight: 700; color: #102B52;">Document Checklist (Bring Originals to School Office):</p>
          <table style="width: 100%; border-collapse: collapse; background: #FFFFFF; border: 1px solid #DBD5C9; font-size: 12px;">
            <thead>
              <tr style="background: #EFECE4; color: #102B52;">
                <th style="padding: 7px 10px; text-align: left;">Document</th>
                <th style="padding: 7px 10px; text-align: left;">Uploaded Copy</th>
                <th style="padding: 7px 10px; text-align: left;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${docsChecklistHtml}
            </tbody>
          </table>

          ${
            app.applying_class === "Class X"
              ? `<p style="margin: 14px 0; padding: 10px 12px; background: #FEF3C7; border-left: 3px solid #D97706; color: #92400E; font-size: 12px;"><strong>CBSE Rule 7.3 Notice:</strong> Class X admission is subject to manual Principal-level eligibility review and CBSE Regional Office approval.</p>`
              : ""
          }

          <div style="margin-top: 16px; padding: 12px; background: #EFECE4; border-left: 4px solid #D9A441; font-size: 12px; color: #2B384A;">
            <strong>Important Information:</strong> ${escapeHtml(MANDATORY_FORM_PURCHASE_DISCLAIMER)}
          </div>
          <p style="margin: 10px 0 0; font-size: 11px; color: #4A586E;">
            <strong>RTE Act, 2009 (Section 13) Notice:</strong> No school or person shall, while admitting a child, collect any capitation fee or subject the child or their parents/guardian to any screening procedure.
          </p>
          <p style="margin: 18px 0 0; font-size: 13px;">
            Warm regards,<br/>
            <strong>Admissions Office</strong><br/>
            Sigma Public School, Khordha, Odisha
          </p>
        </div>
      </div>
    `;

    rows.push({
      email_kind: "PARENT_CONFIRMATION",
      recipient_email: effectiveParentEmail,
      subject,
      text_body: textBody,
      html_body: htmlBody,
    });
  }

  return rows;
}
