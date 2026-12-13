import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { deliverEmail, escapeHtml } from "@/lib/enquiry-email";
import {
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentApi,
} from "@/lib/payments/admin-auth";
import { getCanonicalSiteUrl } from "@/lib/site-url";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import type { PhysicalVerificationStatus } from "@/lib/types";

const verifyDocSchema = z
  .object({
    documentId: z.string().uuid(),
    mode: z.enum(["COPY_REVIEW", "ORIGINAL_VERIFICATION"]),
    copyReviewStatus: z
      .enum(["under_review", "accepted", "replacement_requested"])
      .optional(),
    copyReviewNotes: z.string().trim().max(500).optional().default(""),
    originalPresented: z.boolean().optional(),
    originalVerificationStatus: z
      .enum(["pending", "verified", "discrepancy_found"])
      .optional(),
    discrepancyReason: z.string().trim().max(500).optional().default(""),
    physicalVerificationNotes: z.string().trim().max(500).optional().default(""),
  })
  .strict();

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireStrictPaymentApi(PAYMENT_VIEW_ROLES);
  if (!guard.ok) return guard.response;

  const { id: applicationId } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = verifyDocSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid verification request." },
      { status: 400 }
    );
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: doc } = await supabaseAdmin
    .from("admission_application_documents")
    .select("*")
    .eq("id", parsed.data.documentId)
    .eq("application_id", applicationId)
    .maybeSingle();

  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const nowIso = new Date().toISOString();
  const updates: Record<string, unknown> = {};
  let auditAction = "";
  let oldVal = "";
  let newVal = "";
  let auditNotes = "";

  if (parsed.data.mode === "COPY_REVIEW") {
    if (!parsed.data.copyReviewStatus) {
      return NextResponse.json(
        { error: "copyReviewStatus is required." },
        { status: 400 }
      );
    }
    updates.copy_review_status = parsed.data.copyReviewStatus;
    updates.copy_reviewed_by = guard.auth.userId;
    updates.copy_reviewed_at = nowIso;
    updates.copy_review_notes = parsed.data.copyReviewNotes;
    auditAction = "UPLOADED_COPY_REVIEWED";
    oldVal = String(doc.copy_review_status || "uploaded");
    newVal = parsed.data.copyReviewStatus;
    auditNotes = parsed.data.copyReviewNotes;
  } else {
    if (!parsed.data.originalVerificationStatus) {
      return NextResponse.json(
        { error: "originalVerificationStatus is required." },
        { status: 400 }
      );
    }
    updates.original_presented =
      parsed.data.originalPresented ??
      parsed.data.originalVerificationStatus !== "pending";
    updates.original_verification_status = parsed.data.originalVerificationStatus;
    updates.discrepancy_reason = parsed.data.discrepancyReason;
    updates.physical_verified_by = guard.auth.userId;
    updates.physical_verified_at = nowIso;
    updates.physical_verification_notes = parsed.data.physicalVerificationNotes;
    updates.verification_status =
      parsed.data.originalVerificationStatus === "verified"
        ? "VERIFIED"
        : parsed.data.originalVerificationStatus === "discrepancy_found"
          ? "REJECTED"
          : "PENDING";
    auditAction = "ORIGINAL_DOCUMENT_VERIFIED";
    oldVal = String(doc.original_verification_status || "pending");
    newVal = parsed.data.originalVerificationStatus;
    auditNotes =
      parsed.data.physicalVerificationNotes || parsed.data.discrepancyReason;
  }

  const { error: updErr } = await supabaseAdmin
    .from("admission_application_documents")
    .update(updates)
    .eq("id", doc.id);

  if (updErr) {
    return NextResponse.json(
      { error: "Failed to update document verification." },
      { status: 500 }
    );
  }

  // Recompute application-level physical_verification_status from active docs
  if (parsed.data.mode === "ORIGINAL_VERIFICATION") {
    const { data: activeDocs } = await supabaseAdmin
      .from("admission_application_documents")
      .select("original_verification_status")
      .eq("application_id", applicationId)
      .eq("is_active", true);

    const statuses = (activeDocs ?? []).map(
      (d: { original_verification_status: string }) => d.original_verification_status
    );
    let appPhysStatus: PhysicalVerificationStatus = "pending";
    if (statuses.some((s) => s === "discrepancy_found")) {
      appPhysStatus = "discrepancy_found";
    } else if (statuses.length > 0 && statuses.every((s) => s === "verified")) {
      appPhysStatus = "verified";
    } else if (statuses.some((s) => s === "verified")) {
      appPhysStatus = "partially_verified";
    }

    await supabaseAdmin
      .from("admission_applications")
      .update({ physical_verification_status: appPhysStatus })
      .eq("id", applicationId);
  }

  await supabaseAdmin.from("admission_verification_audit_logs").insert({
    application_id: applicationId,
    document_id: doc.id,
    actor_user_id: guard.auth.userId,
    actor_role: guard.auth.role,
    action: auditAction,
    old_value: oldVal,
    new_value: newVal,
    notes: auditNotes,
  });

  let emailSent = false;
  if (
    parsed.data.mode === "COPY_REVIEW" &&
    parsed.data.copyReviewStatus === "replacement_requested"
  ) {
    const { data: appRow } = await supabaseAdmin
      .from("admission_applications")
      .select(
        "reference_no, student_name, applying_class, academic_session, email, admission_session_id"
      )
      .eq("id", applicationId)
      .maybeSingle();

    let recipientEmail = (appRow?.email || "").trim();
    if (!recipientEmail && appRow?.admission_session_id) {
      const { data: sessRow } = await supabaseAdmin
        .from("admission_sessions")
        .select("parent_email")
        .eq("id", appRow.admission_session_id)
        .maybeSingle();
      recipientEmail = (sessRow?.parent_email || "").trim();
    }

    if (recipientEmail && appRow) {
      const reasonText =
        parsed.data.copyReviewNotes.trim() ||
        "Please provide a clearer, legible scan or photograph of this document.";
      const docLabel = String(doc.document_type || "Document").replaceAll("_", " ");
      const siteUrl = getCanonicalSiteUrl().replace(/\/+$/, "");
      const applyUrl = `${siteUrl}/admissions/apply`;

      const subject = `Action Required: Document Replacement Requested (${appRow.reference_no}) | Sigma Public School, Khordha`;
      const textBody = [
        `Dear Parent/Guardian,`,
        ``,
        `During our document review for your child's admission application at Sigma Public School, Khordha, the School Office has requested a replacement copy for the following document:`,
        ``,
        `- Application Reference: ${appRow.reference_no}`,
        `- Student Name: ${appRow.student_name}`,
        `- Class & Session: ${appRow.applying_class} (${appRow.academic_session})`,
        `- Document Requiring Replacement: ${docLabel}`,
        `- School Office Message: ${reasonText}`,
        ``,
        `Please open ${applyUrl} (or visit the Khordha School Office with the clear copy and original document) to update your submission.`,
        ``,
        `Regards,`,
        `Admissions Office`,
        `Sigma Public School, Khordha`,
      ].join("\n");

      const htmlBody = `
        <div style="font-family: Arial, Helvetica, sans-serif; max-width: 620px; margin: 0 auto; background: #FAF8F4; border: 1px solid #D5CDBE; border-radius: 12px; overflow: hidden; color: #1E2A3A;">
          <div style="background: #102B52; padding: 20px 24px; color: #FFFFFF; border-bottom: 4px solid #D9A441;">
            <p style="margin: 0; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #F4D08A; font-weight: 700;">
              Sigma Public School • Khordha, Odisha
            </p>
            <h1 style="margin: 6px 0 0; font-size: 18px; color: #FFFFFF;">
              Document Replacement Requested
            </h1>
          </div>
          <div style="padding: 22px 24px; font-size: 14px; line-height: 1.6;">
            <p style="margin: 0 0 12px;">Dear Parent/Guardian,</p>
            <p style="margin: 0 0 14px;">
              While reviewing the uploaded documents for your admission application, the School Office has requested a replacement copy for the document below:
            </p>
            <table style="width: 100%; border-collapse: collapse; background: #FFFFFF; border: 1px solid #DBD5C9; border-radius: 8px; margin-bottom: 16px; font-size: 13px;">
              <tr>
                <td style="padding: 9px 12px; border-bottom: 1px solid #EFECE4; font-weight: 700; color: #102B52; width: 42%;">Application Reference</td>
                <td style="padding: 9px 12px; border-bottom: 1px solid #EFECE4; font-family: monospace; font-weight: 700; color: #1D4F91;">${escapeHtml(appRow.reference_no)}</td>
              </tr>
              <tr>
                <td style="padding: 9px 12px; border-bottom: 1px solid #EFECE4; font-weight: 700; color: #102B52;">Student Name</td>
                <td style="padding: 9px 12px; border-bottom: 1px solid #EFECE4;">${escapeHtml(appRow.student_name)}</td>
              </tr>
              <tr>
                <td style="padding: 9px 12px; border-bottom: 1px solid #EFECE4; font-weight: 700; color: #102B52;">Class &amp; Session</td>
                <td style="padding: 9px 12px; border-bottom: 1px solid #EFECE4;">${escapeHtml(appRow.applying_class)} (${escapeHtml(appRow.academic_session)})</td>
              </tr>
              <tr>
                <td style="padding: 9px 12px; border-bottom: 1px solid #EFECE4; font-weight: 700; color: #102B52;">Document</td>
                <td style="padding: 9px 12px; border-bottom: 1px solid #EFECE4; font-weight: 700;">${escapeHtml(docLabel)}</td>
              </tr>
              <tr>
                <td style="padding: 9px 12px; font-weight: 700; color: #92400E;">Office Message</td>
                <td style="padding: 9px 12px; background: #FEF3C7; color: #78350F; font-weight: 600;">${escapeHtml(reasonText)}</td>
              </tr>
            </table>
            <p style="margin: 0 0 16px;">
              Please visit the Khordha School Office with a clear copy and the original document, or check your application portal for updates:
            </p>
            <p style="margin: 0 0 18px;">
              <a href="${escapeHtml(applyUrl)}" style="display: inline-block; background: #102B52; color: #FFFFFF; text-decoration: none; font-weight: 700; padding: 11px 18px; border-radius: 8px; border: 1px solid #D9A441;">
                Open Admission Portal
              </a>
            </p>
            <p style="margin: 0; font-size: 13px; color: #4A586E;">
              Regards,<br />
              <strong>Admissions Office, Sigma Public School, Khordha</strong>
            </p>
          </div>
        </div>
      `;

      const delivery = await deliverEmail({
        to: recipientEmail,
        subject,
        text: textBody,
        html: htmlBody,
      });
      emailSent = delivery.sent;
    }
  }

  return NextResponse.json({ ok: true, emailSent });
}
