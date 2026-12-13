import Link from "next/link";
import { redirect } from "next/navigation";
import { UserCheck } from "lucide-react";
import {
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";

export const dynamic = "force-dynamic";

const STATUS_LABELS: Record<string, string> = {
  not_started: "Not Started",
  not_decided: "Not Decided",
  not_approved: "Not Approved",
  partially_verified: "Partially Verified",
  discrepancy_found: "Discrepancy Found",
  clarification_required: "Clarification Required",
  under_review: "Under Review",
  upload_pending: "Upload Pending",
  reupload_required: "Re-upload Required",
  not_applicable: "Not Applicable",
};

function formatStatusLabel(value: string | null | undefined, fallback = "-"): string {
  if (!value) return fallback;
  const normalized = value.trim().toLowerCase();
  if (STATUS_LABELS[normalized]) return STATUS_LABELS[normalized];
  return normalized
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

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

      <div className="hidden md:block overflow-x-auto rounded-xl border border-[#DBD5C9] bg-[#FAF8F4]">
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
                    <Link href={`/admin/admissions/${a.id}`} className="hover:underline">
                      {a.reference_no}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/admissions/${a.id}`}
                      className="font-semibold text-[#102B52] hover:underline"
                    >
                      {a.student_name}
                    </Link>
                    <div className="text-[#64748B]">
                      {a.applying_class} • {a.academic_session}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-semibold text-amber-800">
                    {formatStatusLabel(a.physical_verification_status)}
                  </td>
                  <td className="px-4 py-3 font-bold text-[#102B52]">
                    {formatStatusLabel(a.admission_decision, "Not Decided")}
                  </td>
                  <td className="px-4 py-3 text-[#64748B]">
                    {a.admission_decision_at
                      ? new Date(a.admission_decision_at).toLocaleDateString("en-IN")
                      : "-"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/admissions/${a.id}`}
                      className="sps-btn inline-flex min-h-11 items-center justify-center rounded-lg bg-[#102B52] px-3 py-2 font-semibold text-white whitespace-nowrap"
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

      <div className="space-y-3 md:hidden">
        {(apps ?? []).length === 0 ? (
          <div className="rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] px-4 py-8 text-center text-xs text-[#64748B]">
            No applications found.
          </div>
        ) : (
          (apps ?? []).map((a) => (
            <div
              key={a.id}
              className="space-y-3 rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] p-4 text-xs"
            >
              <div className="space-y-0.5">
                <Link
                  href={`/admin/admissions/${a.id}`}
                  className="block font-mono text-xs font-bold text-[#102B52] hover:underline"
                >
                  {a.reference_no}
                </Link>
                <Link
                  href={`/admin/admissions/${a.id}`}
                  className="block text-sm font-semibold text-[#102B52] hover:underline break-words"
                >
                  {a.student_name}
                </Link>
                <div className="text-[#64748B]">
                  {a.applying_class} • {a.academic_session}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-[#DBD5C9] pt-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-[#64748B]">
                    Physical Verification
                  </div>
                  <div className="font-semibold text-amber-800">
                    {formatStatusLabel(a.physical_verification_status)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-[#64748B]">
                    Admission Decision
                  </div>
                  <div className="font-bold text-[#102B52]">
                    {formatStatusLabel(a.admission_decision, "Not Decided")}
                  </div>
                </div>
                <div className="col-span-2">
                  <div className="text-[11px] uppercase tracking-wide text-[#64748B]">
                    Decision Date
                  </div>
                  <div className="text-[#475569]">
                    {a.admission_decision_at
                      ? new Date(a.admission_decision_at).toLocaleDateString("en-IN")
                      : "-"}
                  </div>
                </div>
              </div>

              <Link
                href={`/admin/admissions/${a.id}`}
                className="sps-btn inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-[#102B52] px-4 py-2.5 text-xs font-semibold text-white"
              >
                Record Decision
              </Link>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
