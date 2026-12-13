import Link from "next/link";
import { redirect } from "next/navigation";
import { Receipt } from "lucide-react";
import {
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminPurchasedFormsPage() {
  const guard = await requireStrictPaymentPage(PAYMENT_VIEW_ROLES);
  if (!guard.ok) redirect(guard.redirectTo);

  const [{ data: orders }, { data: drafts }] = await Promise.all([
    guard.auth.supabase
      .from("admission_payment_orders")
      .select(
        "id, payment_reference, academic_session, applying_class, amount_paise, payment_environment, payment_method, payment_status, verification_type, admission_application_id, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(200),
    guard.auth.supabase
      .from("admission_form_drafts")
      .select("payment_order_id, form_status, updated_at")
      .limit(500),
  ]);

  const draftMap = new Map(
    (drafts ?? []).map((d) => [d.payment_order_id, d])
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#102B52]">
          <Receipt className="h-6 w-6 text-[#D9A441]" />
          Purchased Admission Forms
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          ₹100 Admission Form purchases and their form completion/draft status.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#DBD5C9] bg-[#FAF8F4]">
        <table className="w-full min-w-[820px] text-left text-xs">
          <thead className="border-b border-[#DBD5C9] bg-[#EFECE4] uppercase text-[#102B52]">
            <tr>
              <th className="px-4 py-3 font-bold">Form Purchase Ref</th>
              <th className="px-4 py-3 font-bold">Session / Class</th>
              <th className="px-4 py-3 font-bold">Fee</th>
              <th className="px-4 py-3 font-bold">Payment Status</th>
              <th className="px-4 py-3 font-bold">Form Status</th>
              <th className="px-4 py-3 font-bold">Env</th>
              <th className="px-4 py-3 font-bold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DBD5C9]">
            {(orders ?? []).length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[#64748B]">
                  No admission forms purchased yet.
                </td>
              </tr>
            ) : (
              (orders ?? []).map((o) => {
                const draft = draftMap.get(o.id);
                const formSt = o.admission_application_id
                  ? "submitted"
                  : draft?.form_status ?? (o.payment_status === "paid" ? "form_purchased" : "locked");
                return (
                  <tr key={o.id} className="hover:bg-[#EFECE4]/50">
                    <td className="px-4 py-3 font-mono font-semibold text-[#102B52]">
                      {o.payment_reference}
                    </td>
                    <td className="px-4 py-3">
                      {o.applying_class} ({o.academic_session})
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      ₹{(o.amount_paise / 100).toFixed(0)}
                    </td>
                    <td className="px-4 py-3 font-semibold">{o.payment_status}</td>
                    <td className="px-4 py-3 font-semibold text-[#1D4F91]">
                      {formSt}
                    </td>
                    <td className="px-4 py-3 uppercase">{o.payment_environment}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <Link
                          href={`/admin/payments/transactions/${o.id}`}
                          className="sps-btn rounded-lg border border-[#DBD5C9] bg-white px-3 py-1.5 font-semibold text-[#102B52]"
                        >
                          Payment
                        </Link>
                        {o.admission_application_id ? (
                          <Link
                            href={`/admin/admissions/${o.admission_application_id}`}
                            className="sps-btn rounded-lg bg-[#102B52] px-3 py-1.5 font-semibold text-white"
                          >
                            Application
                          </Link>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
