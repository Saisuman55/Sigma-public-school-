import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { verifyFileMagicBytes } from "@/lib/admissions/document-security";
import { getSchoolSettings } from "@/lib/data";
import {
  readFormAccessToken,
  verifyApplicationAccessToken,
} from "@/lib/payments/access-token";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { isTrustedSameOriginRequest } from "@/lib/validation/enquiry";

export async function GET(request: NextRequest) {
  const rawToken = readFormAccessToken(request);
  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const check = await verifyApplicationAccessToken(supabaseAdmin, { rawToken });
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 401 });
  }

  const ownerCol = check.admissionSessionId
    ? "admission_session_id"
    : "payment_order_id";
  const ownerId = check.admissionSessionId ?? check.paymentOrderId;

  const { data: docs, error } = await supabaseAdmin
    .from("admission_application_documents")
    .select(
      "id, requirement_key, document_type, storage_bucket, storage_path, original_file_name, mime_type, file_size_bytes, copy_review_status, created_at"
    )
    .eq(ownerCol, ownerId)
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: "Unable to load documents." }, { status: 500 });
  }

  const enriched = await Promise.all(
    (docs ?? []).map(async (doc) => {
      let previewUrl: string | null = null;
      const { data: signed } = await supabaseAdmin.storage
        .from(doc.storage_bucket || "private-admissions")
        .createSignedUrl(doc.storage_path, 300);
      previewUrl = signed?.signedUrl ?? null;
      return {
        id: doc.id,
        requirement_key: doc.requirement_key,
        document_type: doc.document_type,
        original_file_name: doc.original_file_name,
        mime_type: doc.mime_type,
        file_size_bytes: doc.file_size_bytes,
        copy_review_status: doc.copy_review_status,
        created_at: doc.created_at,
        previewUrl,
      };
    })
  );

  return NextResponse.json({ documents: enriched });
}

export async function POST(request: NextRequest) {
  if (!isTrustedSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin upload denied." }, { status: 403 });
  }

  const rawToken = readFormAccessToken(request);
  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const check = await verifyApplicationAccessToken(supabaseAdmin, { rawToken });
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Invalid multipart upload." }, { status: 400 });
  }

  const file = formData.get("file");
  const requirementKey = String(formData.get("requirement_key") || "").trim();
  const documentType = String(formData.get("document_type") || "").trim();

  if (!(file instanceof File) || !requirementKey || !documentType) {
    return NextResponse.json(
      { error: "File, requirement_key, and document_type are required." },
      { status: 400 }
    );
  }

  const ownerCol = check.admissionSessionId
    ? "admission_session_id"
    : "payment_order_id";
  const ownerId = check.admissionSessionId ?? check.paymentOrderId;

  const [settings, { data: reqRow }, { data: existingDocs }] = await Promise.all([
    getSchoolSettings(),
    supabaseAdmin
      .from("admission_document_requirements")
      .select("max_file_size_mb, document_type, is_active")
      .eq("requirement_key", requirementKey)
      .maybeSingle(),
    supabaseAdmin
      .from("admission_application_documents")
      .select("id, file_size_bytes, requirement_key")
      .eq(ownerCol, ownerId)
      .eq("is_active", true),
  ]);

  const maxPerFileMb = reqRow?.max_file_size_mb ?? settings.max_file_size_mb ?? 5;
  const maxTotalMb = settings.max_total_upload_mb ?? 25;

  if (file.size <= 0 || file.size > maxPerFileMb * 1024 * 1024) {
    return NextResponse.json(
      { error: `File size must be between 1 byte and ${maxPerFileMb} MB.` },
      { status: 400 }
    );
  }

  const activeOthersBytes = (existingDocs ?? [])
    .filter((d) => d.requirement_key !== requirementKey)
    .reduce((sum, d) => sum + (d.file_size_bytes || 0), 0);

  if (activeOthersBytes + file.size > maxTotalMb * 1024 * 1024) {
    return NextResponse.json(
      { error: `Total uploaded documents cannot exceed ${maxTotalMb} MB.` },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const magic = verifyFileMagicBytes(bytes);
  if (!magic.ok) {
    return NextResponse.json({ error: magic.error }, { status: 400 });
  }

  const safePath = `${check.academicSession}/${ownerId}/${requirementKey}-${randomUUID()}.${magic.ext}`;

  const { error: uploadErr } = await supabaseAdmin.storage
    .from("private-admissions")
    .upload(safePath, bytes, {
      contentType: magic.mimeType,
      upsert: false,
    });

  if (uploadErr) {
    console.error("[admissions/documents] upload_failed", { message: uploadErr.message });
    return NextResponse.json(
      { error: "Unable to store document securely. Please try again." },
      { status: 500 }
    );
  }

  const sanitizedOriginalName = file.name
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 120);

  const { data: inserted, error: insertErr } = await supabaseAdmin
    .from("admission_application_documents")
    .insert({
      ...(check.admissionSessionId
        ? { admission_session_id: check.admissionSessionId }
        : { payment_order_id: check.paymentOrderId }),
      requirement_key: requirementKey,
      document_type: reqRow?.document_type || documentType,
      storage_bucket: "private-admissions",
      storage_path: safePath,
      original_file_name: sanitizedOriginalName,
      mime_type: magic.mimeType,
      file_size_bytes: file.size,
      is_active: true,
      copy_review_status: "uploaded",
      original_verification_status: "pending",
      verification_status: "PENDING",
    })
    .select("id, requirement_key, document_type, original_file_name, mime_type, file_size_bytes, copy_review_status, created_at")
    .single();

  if (insertErr || !inserted) {
    return NextResponse.json(
      { error: "Failed to record uploaded document metadata." },
      { status: 500 }
    );
  }

  // Soft-archive any previous active file for this requirement_key (maintains replacement history!)
  const previousForReq = (existingDocs ?? []).filter(
    (d) => d.requirement_key === requirementKey
  );
  if (previousForReq.length > 0) {
    await supabaseAdmin
      .from("admission_application_documents")
      .update({
        is_active: false,
        replaced_by_document_id: inserted.id,
      })
      .in(
        "id",
        previousForReq.map((d) => d.id)
      );
  }

  const { data: signed } = await supabaseAdmin.storage
    .from("private-admissions")
    .createSignedUrl(safePath, 300);

  return NextResponse.json(
    {
      document: {
        ...inserted,
        previewUrl: signed?.signedUrl ?? null,
      },
    },
    { status: 201 }
  );
}
