import { NextResponse, type NextRequest } from "next/server";
import {
  readFormAccessToken,
  verifyApplicationAccessToken,
} from "@/lib/payments/access-token";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import {
  isTrustedSameOriginRequest,
  readBoundedJsonBody,
} from "@/lib/validation/enquiry";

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

  const { data: draft } = await supabaseAdmin
    .from("admission_form_drafts")
    .select("draft_payload, form_status, updated_at")
    .eq(ownerCol, ownerId)
    .maybeSingle();

  return NextResponse.json({
    formStatus: draft?.form_status ?? "draft",
    draftPayload: draft?.draft_payload ?? {},
    updatedAt: draft?.updated_at ?? null,
  });
}

export async function PUT(request: NextRequest) {
  if (!isTrustedSameOriginRequest(request)) {
    return NextResponse.json({ error: "Cross-origin request denied." }, { status: 403 });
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

  const bodyResult = await readBoundedJsonBody(request, 64 * 1024);
  if (!bodyResult.ok || !bodyResult.data || typeof bodyResult.data !== "object") {
    return NextResponse.json({ error: "Invalid draft payload." }, { status: 400 });
  }

  const ownerCol = check.admissionSessionId
    ? "admission_session_id"
    : "payment_order_id";
  const ownerId = check.admissionSessionId ?? check.paymentOrderId;

  const { data: existing } = await supabaseAdmin
    .from("admission_form_drafts")
    .select("form_status")
    .eq(ownerCol, ownerId)
    .maybeSingle();

  if (existing?.form_status === "submitted") {
    return NextResponse.json(
      { error: "Submitted applications cannot be modified as drafts." },
      { status: 409 }
    );
  }

  const nowIso = new Date().toISOString();
  const { error } = await supabaseAdmin.from("admission_form_drafts").upsert(
    {
      ...(check.admissionSessionId
        ? { admission_session_id: check.admissionSessionId }
        : { payment_order_id: check.paymentOrderId }),
      academic_session: check.academicSession,
      applying_class: check.applyingClass,
      draft_payload: bodyResult.data,
      form_status: "draft",
      updated_at: nowIso,
    },
    { onConflict: ownerCol }
  );

  if (error) {
    return NextResponse.json({ error: "Unable to save draft." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, formStatus: "draft", updatedAt: nowIso });
}
