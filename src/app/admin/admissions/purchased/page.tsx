import { redirect } from "next/navigation";
import {
  AdminPurchasedFormsClient,
  type AdminFormPurchaseRow,
} from "@/components/AdminPurchasedFormsClient";
import {
  PAYMENT_ADMIN_ROLES,
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminPurchasedFormsPage() {
  const guard = await requireStrictPaymentPage(PAYMENT_VIEW_ROLES);
  if (!guard.ok) redirect(guard.redirectTo);

  const [
    { data: sessions },
    { data: orders },
    { data: drafts },
    { data: entitlements },
    { data: outbox },
  ] = await Promise.all([
    guard.auth.supabase
      .from("admission_sessions")
      .select(
        "id, parent_email, academic_session, applying_class, legacy_payment_order_id, admission_application_id, form_status, created_at, updated_at"
      )
      .order("updated_at", { ascending: false })
      .limit(200),
    guard.auth.supabase
      .from("admission_payment_orders")
      .select(
        "id, payment_reference, parent_email, academic_session, applying_class, amount_paise, payment_environment, payment_status, verification_type, admission_application_id, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(200),
    guard.auth.supabase
      .from("admission_form_drafts")
      .select("payment_order_id, admission_session_id, form_status, updated_at, created_at")
      .limit(500),
    guard.auth.supabase
      .from("admission_form_entitlements")
      .select("payment_order_id, form_access_status")
      .limit(500),
    guard.auth.supabase
      .from("email_outbox")
      .select("payment_order_id, status")
      .eq("email_kind", "ADMISSION_FORM_PAYMENT_CONFIRMED")
      .limit(500),
  ]);

  const draftBySessionMap = new Map<
    string,
    { form_status: string; updated_at: string }
  >();
  const draftByOrderMap = new Map<
    string,
    { form_status: string; updated_at: string }
  >();
  for (const d of drafts ?? []) {
    const info = {
      form_status: d.form_status,
      updated_at: d.updated_at ?? d.created_at,
    };
    if (d.admission_session_id) {
      draftBySessionMap.set(d.admission_session_id, info);
    }
    if (d.payment_order_id) {
      draftByOrderMap.set(d.payment_order_id, info);
    }
  }

  const entMap = new Map(
    (entitlements ?? []).map((e) => [e.payment_order_id, e.form_access_status])
  );
  const outboxMap = new Map(
    (outbox ?? []).map((o) => [o.payment_order_id, o.status])
  );

  const legacyOrderIds = new Set((orders ?? []).map((o) => o.id));

  const sessionRows: AdminFormPurchaseRow[] = (sessions ?? [])
    .filter(
      (s) => !s.legacy_payment_order_id || !legacyOrderIds.has(s.legacy_payment_order_id)
    )
    .map((s) => {
      const draft = draftBySessionMap.get(s.id);
      const draftStatus = s.admission_application_id
        ? "submitted"
        : draft?.form_status ?? s.form_status ?? "session_active";
      return {
        id: `session:${s.id}`,
        source: "email_otp",
        parent_email: s.parent_email,
        academic_session: s.academic_session,
        applying_class: s.applying_class,
        draftStatus,
        lastUpdated: draft?.updated_at ?? s.updated_at ?? s.created_at,
        admission_application_id: s.admission_application_id ?? null,
        created_at: s.created_at,
        payment_order_id: null,
        payment_reference: "",
        payment_status: "none",
        amount_paise: 0,
        payment_environment: "-",
        emailStatus: "-",
        formAccessStatus: "active",
      };
    });

  const legacyRows: AdminFormPurchaseRow[] = (orders ?? []).map((o) => {
    const draft = draftByOrderMap.get(o.id);
    const draftStatus = o.admission_application_id
      ? "submitted"
      : draft?.form_status ??
        (o.payment_status === "paid" ? "form_purchased" : "locked");
    return {
      id: o.id,
      source: "legacy",
      parent_email: o.parent_email,
      academic_session: o.academic_session,
      applying_class: o.applying_class,
      draftStatus,
      lastUpdated: draft?.updated_at ?? o.created_at,
      admission_application_id: o.admission_application_id ?? null,
      created_at: o.created_at,
      payment_order_id: o.id,
      payment_reference: o.payment_reference,
      payment_status: o.payment_status,
      amount_paise: o.amount_paise,
      payment_environment: o.payment_environment,
      emailStatus:
        outboxMap.get(o.id) ?? (o.payment_status === "paid" ? "NOT_QUEUED" : "-"),
      formAccessStatus:
        entMap.get(o.id) ?? (o.payment_status === "paid" ? "active" : "locked"),
    };
  });

  const rows: AdminFormPurchaseRow[] = [...sessionRows, ...legacyRows].sort(
    (a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime()
  );

  return (
    <AdminPurchasedFormsClient
      rows={rows}
      canTriggerEmail={PAYMENT_ADMIN_ROLES.includes(guard.auth.role)}
    />
  );
}
