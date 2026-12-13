import Link from "next/link";
import { redirect } from "next/navigation";
import { UserCheck } from "lucide-react";
import {
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminAdmissionDecisionsPage() {
  const guard = await requireStrictPaymentPage(PAYMENT_VIEW_ROLES);
  if (!guard.ok) redirect(guard.redirectTo);

  const { data: apps } = await guard.auth.supabase
    .from("admission_applications")
    .select(
      "id, reference_no, academic_session, applying_class, student_name, physical_verification_status, admission_decision, admission_decision_at, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#102B52]">
          <UserCheck className="h-6 w-6 text-[#D9A441]" />
          School Admission Decisions
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Independent school-controlled admission decisions (separate from online application submission and original document verification).
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#DBD5C9] bg-[#FAF8F4]">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="border-b border-[#DBD5C9] bg-[#EFECE4] uppercase text-[#102B52]">
            <tr>
              <th className="px-4 py-3 font-bold">Ref No</th>
              <th className="px-4 py-3 font-bold">Student / Class</th>
              <th className="px-4 py-3 font-bold">Physical Verification</th>
              <th className="px-4 py-3 font-bold">Admission Decision</th>
              <th className="px-4 py-3 font-bold">Decision Date</th>
              <th className="px-4 py-3 font-bold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DBD5C9]">
            {(apps ?? []).length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                  No applications found.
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
                    <div className="text-[#64748B]">
                      {a.applying_class} • {a.academic_session}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-semibold text-amber-800">
                    {a.physical_verification_status}
                  </td>
                  <td className="px-4 py-3 font-bold text-[#102B52]">
                    {a.admission_decision}
                  </td>
                  <td className="px-4 py-3 text-[#64748B]">
                    {a.admission_decision_at
                      ? new Date(a.admission_decision_at).toLocaleDateString("en-IN")
                      : "-"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/admissions/${a.id}`}
                      className="sps-btn rounded-lg bg-[#102B52] px-3 py-1.5 font-semibold text-white"
                    >
                      Record Decision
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
