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

  const [{ data: orders }, { data: drafts }, { data: entitlements }, { data: outbox }] =
    await Promise.all([
      guard.auth.supabase
        .from("admission_payment_orders")
        .select(
          "id, payment_reference, parent_email, academic_session, applying_class, amount_paise, payment_environment, payment_status, verification_type, admission_application_id, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(200),
      guard.auth.supabase
        .from("admission_form_drafts")
        .select("payment_order_id, form_status")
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

  const draftMap = new Map(
    (drafts ?? []).map((d) => [d.payment_order_id, d.form_status])
  );
  const entMap = new Map(
    (entitlements ?? []).map((e) => [e.payment_order_id, e.form_access_status])
  );
  const outboxMap = new Map(
    (outbox ?? []).map((o) => [o.payment_order_id, o.status])
  );

  const rows: AdminFormPurchaseRow[] = (orders ?? []).map((o) => ({
    ...o,
    emailStatus: outboxMap.get(o.id) ?? (o.payment_status === "paid" ? "NOT_QUEUED" : "-"),
    formAccessStatus:
      entMap.get(o.id) ?? (o.payment_status === "paid" ? "active" : "locked"),
    draftStatus: o.admission_application_id
      ? "submitted"
      : draftMap.get(o.id) ?? (o.payment_status === "paid" ? "form_purchased" : "locked"),
  }));

  return (
    <AdminPurchasedFormsClient
      rows={rows}
      canTriggerEmail={PAYMENT_ADMIN_ROLES.includes(guard.auth.role)}
    />
  );
}
