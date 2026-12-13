import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentApi,
} from "@/lib/payments/admin-auth";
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

  return NextResponse.json({ ok: true });
}
