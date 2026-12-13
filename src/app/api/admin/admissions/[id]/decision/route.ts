import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  PAYMENT_ADMIN_ROLES,
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentApi,
} from "@/lib/payments/admin-auth";
import { createServiceRoleClient } from "@/lib/supabase/admin";

const decisionSchema = z
  .object({
    formStatus: z
      .enum([
        "submitted",
        "under_school_review",
        "clarification_required",
        "application_closed",
      ])
      .optional(),
    physicalVerificationStatus: z
      .enum([
        "not_started",
        "pending",
        "partially_verified",
        "verified",
        "discrepancy_found",
      ])
      .optional(),
    applicationStatus: z
      .enum([
        "SUBMITTED",
        "UNDER_REVIEW",
        "DOCS_VERIFIED",
        "ADMITTED",
        "WAITLISTED",
        "WITHDRAWN",
      ])
      .optional(),
    principalReviewStatus: z
      .enum(["NOT_REQUIRED", "PENDING_REVIEW", "APPROVED", "DECLINED"])
      .optional(),
    allottedClass: z.string().trim().max(40).optional(),
    allottedAdmissionNo: z.string().trim().max(60).optional(),
    clarificationMessage: z.string().trim().max(500).optional(),
    admissionDecision: z
      .enum(["not_decided", "approved", "not_approved", "waitlisted"])
      .optional(),
    admissionDecisionNotes: z.string().trim().max(500).optional(),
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
  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid decision payload." },
      { status: 400 }
    );
  }

  // Only SUPER_ADMIN or SCHOOL_ADMIN can record final admission_decision
  if (
    parsed.data.admissionDecision &&
    parsed.data.admissionDecision !== "not_decided" &&
    !PAYMENT_ADMIN_ROLES.includes(guard.auth.role)
  ) {
    return NextResponse.json(
      { error: "Only School Admin or Super Admin may record an admission decision." },
      { status: 403 }
    );
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: app } = await supabaseAdmin
    .from("admission_applications")
    .select(
      "id, status, form_status, physical_verification_status, principal_review_status, admission_decision"
    )
    .eq("id", applicationId)
    .maybeSingle();

  if (!app) {
    return NextResponse.json({ error: "Application not found." }, { status: 404 });
  }

  const nowIso = new Date().toISOString();
  const updates: Record<string, unknown> = {};
  if (parsed.data.formStatus) {
    updates.form_status = parsed.data.formStatus;
  }
  if (parsed.data.physicalVerificationStatus) {
    updates.physical_verification_status = parsed.data.physicalVerificationStatus;
  }
  if (parsed.data.applicationStatus) {
    updates.status = parsed.data.applicationStatus;
  }
  if (parsed.data.principalReviewStatus) {
    updates.principal_review_status = parsed.data.principalReviewStatus;
    updates.principal_reviewed_by = guard.auth.userId;
    updates.principal_reviewed_at = nowIso;
  }
  if (parsed.data.allottedClass !== undefined) {
    updates.allotted_class = parsed.data.allottedClass;
  }
  if (parsed.data.allottedAdmissionNo !== undefined) {
    updates.allotted_admission_no = parsed.data.allottedAdmissionNo;
  }
  if (parsed.data.clarificationMessage !== undefined) {
    updates.clarification_message = parsed.data.clarificationMessage;
  }
  if (parsed.data.admissionDecision) {
    updates.admission_decision = parsed.data.admissionDecision;
    updates.admission_decision_by = guard.auth.userId;
    updates.admission_decision_at = nowIso;
    updates.admission_decision_notes = parsed.data.admissionDecisionNotes ?? "";
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ ok: true });
  }

  const { error } = await supabaseAdmin
    .from("admission_applications")
    .update(updates)
    .eq("id", applicationId);

  if (error) {
    return NextResponse.json(
      { error: "Failed to save admission review." },
      { status: 500 }
    );
  }

  await supabaseAdmin.from("admission_verification_audit_logs").insert({
    application_id: applicationId,
    actor_user_id: guard.auth.userId,
    actor_role: guard.auth.role,
    action: parsed.data.admissionDecision
      ? "ADMISSION_DECISION_RECORDED"
      : parsed.data.physicalVerificationStatus
        ? "PHYSICAL_VERIFICATION_UPDATED"
        : "FORM_STATUS_UPDATED",
    old_value: String(
      parsed.data.admissionDecision
        ? app.admission_decision
        : parsed.data.physicalVerificationStatus
          ? app.physical_verification_status
          : app.form_status
    ),
    new_value: String(
      parsed.data.admissionDecision ??
        parsed.data.physicalVerificationStatus ??
        parsed.data.formStatus ??
        parsed.data.applicationStatus ??
        ""
    ),
    notes:
      parsed.data.admissionDecisionNotes ||
      parsed.data.clarificationMessage ||
      "",
  });

  return NextResponse.json({ ok: true });
}
