import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import {
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminClarificationQueuePage() {
  const guard = await requireStrictPaymentPage(PAYMENT_VIEW_ROLES);
  if (!guard.ok) redirect(guard.redirectTo);

  const { data: apps } = await guard.auth.supabase
    .from("admission_applications")
    .select(
      "id, reference_no, applying_class, student_name, primary_mobile, clarification_message, age_proof_alternative_requested, updated_at"
    )
    .or("form_status.eq.clarification_required,age_proof_alternative_requested.eq.true")
    .order("updated_at", { ascending: false })
    .limit(200);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#102B52]">
          <AlertCircle className="h-6 w-6 text-[#D9A441]" />
          Applications Awaiting Clarification / Manual Review
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Applications flagged for parent clarification or School Office manual age-proof review.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#DBD5C9] bg-[#FAF8F4]">
        <table className="w-full min-w-[740px] text-left text-xs">
          <thead className="border-b border-[#DBD5C9] bg-[#EFECE4] uppercase text-[#102B52]">
            <tr>
              <th className="px-4 py-3 font-bold">Ref No</th>
              <th className="px-4 py-3 font-bold">Student / Class</th>
              <th className="px-4 py-3 font-bold">Clarification / Review Note</th>
              <th className="px-4 py-3 font-bold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DBD5C9]">
            {(apps ?? []).length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-[#64748B]">
                  No applications awaiting clarification.
                </td>
              </tr>
            ) : (
              (apps ?? []).map((a) => (
                <tr key={a.id} className="hover:bg-[#EFECE4]/50">
                  <td className="px-4 py-3 font-mono font-bold text-[#102B52]">
                    {a.reference_no}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{a.student_name}</div>
                    <div className="text-[#64748B]">{a.applying_class}</div>
                  </td>
                  <td className="px-4 py-3 text-[#475569]">
                    {a.clarification_message ||
                      (a.age_proof_alternative_requested
                        ? "Age proof manual office review requested"
                        : "-")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/admissions/${a.id}`}
                      className="sps-btn rounded-lg bg-[#102B52] px-3 py-1.5 font-semibold text-white"
                    >
                      Open Review
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
