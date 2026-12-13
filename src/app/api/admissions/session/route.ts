import { NextResponse, type NextRequest } from "next/server";
import {
  clearFormAccessCookie,
  readFormAccessToken,
  verifyApplicationAccessToken,
} from "@/lib/payments/access-token";
import { createServiceRoleClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  const rawToken = readFormAccessToken(request);
  if (!rawToken) {
    return NextResponse.json({ unlocked: false });
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ unlocked: false }, { status: 503 });
  }

  const check = await verifyApplicationAccessToken(supabaseAdmin, { rawToken });
  if (!check.ok) {
    const res = NextResponse.json({ unlocked: false, error: check.error });
    clearFormAccessCookie(res);
    return res;
  }

  if (check.admissionSessionId) {
    const [{ data: sess }, { data: draft }, { data: docs }] = await Promise.all([
      supabaseAdmin
        .from("admission_sessions")
        .select(
          "id, parent_email, academic_session, applying_class, form_status, admission_application_id"
        )
        .eq("id", check.admissionSessionId)
        .maybeSingle(),
      supabaseAdmin
        .from("admission_form_drafts")
        .select("draft_payload, form_status, updated_at")
        .eq("admission_session_id", check.admissionSessionId)
        .maybeSingle(),
      supabaseAdmin
        .from("admission_application_documents")
        .select(
          "id, requirement_key, document_type, original_file_name, mime_type, file_size_bytes, copy_review_status, created_at"
        )
        .eq("admission_session_id", check.admissionSessionId)
        .eq("is_active", true)
        .order("created_at", { ascending: true }),
    ]);

    if (!sess || sess.admission_application_id) {
      const res = NextResponse.json({
        unlocked: false,
        applicationSubmitted: Boolean(sess?.admission_application_id),
      });
      clearFormAccessCookie(res);
      return res;
    }

    return NextResponse.json({
      unlocked: true,
      admissionSessionId: sess.id,
      parentEmail: sess.parent_email || "",
      academicSession: sess.academic_session,
      applyingClass: sess.applying_class,
      formStatus: draft?.form_status ?? "draft",
      draftPayload: (draft?.draft_payload as Record<string, unknown>) ?? {},
      draftUpdatedAt: draft?.updated_at ?? null,
      documents: docs ?? [],
    });
  }

  const [{ data: order }, { data: draft }, { data: docs }] = await Promise.all([
    supabaseAdmin
      .from("admission_payment_orders")
      .select(
        "id, payment_reference, parent_email, academic_session, applying_class, amount_paise, currency, payment_status, verification_type, paid_at, verified_at, admission_application_id"
      )
      .eq("id", check.paymentOrderId)
      .maybeSingle(),
    supabaseAdmin
      .from("admission_form_drafts")
      .select("draft_payload, form_status, updated_at")
      .eq("payment_order_id", check.paymentOrderId)
      .maybeSingle(),
    supabaseAdmin
      .from("admission_application_documents")
      .select(
        "id, requirement_key, document_type, original_file_name, mime_type, file_size_bytes, copy_review_status, created_at"
      )
      .eq("payment_order_id", check.paymentOrderId)
      .eq("is_active", true)
      .order("created_at", { ascending: true }),
  ]);

  if (!order || order.payment_status !== "paid" || order.admission_application_id) {
    const res = NextResponse.json({
      unlocked: false,
      applicationSubmitted: Boolean(order?.admission_application_id),
    });
    clearFormAccessCookie(res);
    return res;
  }

  return NextResponse.json({
    unlocked: true,
    paymentOrderId: order.id,
    paymentReference: order.payment_reference,
    parentEmail: order.parent_email || "",
    academicSession: order.academic_session,
    applyingClass: order.applying_class,
    amountPaise: order.amount_paise,
    currency: order.currency,
    paymentStatus: order.payment_status,
    verificationType: order.verification_type,
    paidAt: order.paid_at,
    verifiedAt: order.verified_at,
    formStatus: draft?.form_status ?? "form_purchased",
    draftPayload: (draft?.draft_payload as Record<string, unknown>) ?? {},
    draftUpdatedAt: draft?.updated_at ?? null,
    documents: docs ?? [],
  });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  clearFormAccessCookie(res);
  return res;
}
