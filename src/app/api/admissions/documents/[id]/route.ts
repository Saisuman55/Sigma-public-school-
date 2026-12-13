import { NextResponse, type NextRequest } from "next/server";
import {
  readFormAccessToken,
  verifyApplicationAccessToken,
} from "@/lib/payments/access-token";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { isTrustedSameOriginRequest } from "@/lib/validation/enquiry";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isTrustedSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request denied." }, { status: 403 });
  }

  const { id } = await context.params;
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

  const { data: doc } = await supabaseAdmin
    .from("admission_application_documents")
    .select("id, application_id, payment_order_id, admission_session_id")
    .eq("id", id)
    .eq(ownerCol, ownerId)
    .maybeSingle();

  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  if (doc.application_id) {
    return NextResponse.json(
      { error: "Documents cannot be removed after the admission form is submitted." },
      { status: 409 }
    );
  }

  // Soft-archive rather than hard-delete to preserve auditability
  const { error } = await supabaseAdmin
    .from("admission_application_documents")
    .update({ is_active: false })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: "Unable to remove document." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
