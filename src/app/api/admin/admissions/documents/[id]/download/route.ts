import { NextResponse, type NextRequest } from "next/server";
import {
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentApi,
} from "@/lib/payments/admin-auth";
import { createServiceRoleClient } from "@/lib/supabase/admin";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireStrictPaymentApi(PAYMENT_VIEW_ROLES);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: doc } = await supabaseAdmin
    .from("admission_application_documents")
    .select("id, application_id, storage_bucket, storage_path, original_file_name")
    .eq("id", id)
    .maybeSingle();

  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const { data: signed, error } = await supabaseAdmin.storage
    .from(doc.storage_bucket || "private-admissions")
    .createSignedUrl(doc.storage_path, 60);

  if (error || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Unable to generate signed download URL." },
      { status: 500 }
    );
  }

  await supabaseAdmin.from("admission_verification_audit_logs").insert({
    application_id: doc.application_id,
    document_id: doc.id,
    actor_user_id: guard.auth.userId,
    actor_role: guard.auth.role,
    action: "DOCUMENT_SIGNED_URL_VIEWED",
    notes: `Viewed ${doc.original_file_name || doc.storage_path}`,
  });

  return NextResponse.json({
    signedUrl: signed.signedUrl,
    fileName: doc.original_file_name,
  });
}
