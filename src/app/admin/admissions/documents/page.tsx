import Link from "next/link";
import { redirect } from "next/navigation";
import { FileSearch } from "lucide-react";
import {
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";

export const dynamic = "force-dynamic";

export default async function AdminUploadedDocumentsPage() {
  const guard = await requireStrictPaymentPage(PAYMENT_VIEW_ROLES);
  if (!guard.ok) redirect(guard.redirectTo);

  const [{ data: docs }, { data: requirements }] = await Promise.all([
    guard.auth.supabase
      .from("admission_application_documents")
      .select(
        "id, application_id, document_type, original_file_name, file_size_bytes, copy_review_status, original_verification_status, created_at"
      )
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(200),
    guard.auth.supabase
      .from("admission_document_requirements")
      .select("requirement_key, label, is_required, max_file_size_mb, applicable_classes")
      .order("display_order", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#102B52]">
          <FileSearch className="h-6 w-6 text-[#D9A441]" />
          Uploaded Digital Documents &amp; Class Rules
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Review uploaded digital copies independently from physical original-document verification.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#DBD5C9] bg-[#FAF8F4]">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="border-b border-[#DBD5C9] bg-[#EFECE4] uppercase text-[#102B52]">
            <tr>
              <th className="px-4 py-3 font-bold">Document Type</th>
              <th className="px-4 py-3 font-bold">File Name</th>
              <th className="px-4 py-3 font-bold">Copy Review</th>
              <th className="px-4 py-3 font-bold">Original Physical Status</th>
              <th className="px-4 py-3 font-bold">Uploaded</th>
              <th className="px-4 py-3 font-bold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DBD5C9]">
            {(docs ?? []).length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                  No uploaded documents yet.
                </td>
              </tr>
            ) : (
              (docs ?? []).map((d) => (
                <tr key={d.id} className="hover:bg-[#EFECE4]/50">
                  <td className="px-4 py-3 font-semibold text-[#102B52]">
                    {d.document_type}
                  </td>
                  <td className="px-4 py-3">
                    {d.original_file_name || "-"}{" "}
                    <span className="text-[#64748B]">
                      ({d.file_size_bytes ? `${(d.file_size_bytes / 1024).toFixed(0)} KB` : "-"})
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold">{d.copy_review_status}</td>
                  <td className="px-4 py-3 font-semibold text-amber-800">
                    {d.original_verification_status}
                  </td>
                  <td className="px-4 py-3 text-[#64748B]">
                    {new Date(d.created_at).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {d.application_id ? (
                      <Link
                        href={`/admin/admissions/${d.application_id}`}
                        className="sps-btn rounded-lg bg-[#102B52] px-3 py-1.5 font-semibold text-white"
                      >
                        Review in Application
                      </Link>
                    ) : (
                      <span className="text-[#94A3B8]">Draft upload</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <section className="rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] p-5 space-y-3">
        <h2 className="text-base font-bold text-[#102B52]">
          Configured Per-Class Document Requirements
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {(requirements ?? []).map((r) => (
            <div
              key={r.requirement_key}
              className="rounded-lg border border-[#DBD5C9] bg-white p-3 text-xs space-y-1"
            >
              <div className="font-bold text-[#102B52]">
                {r.label} ({r.is_required ? "Required" : "Optional"}, Max {r.max_file_size_mb} MB)
              </div>
              <div className="text-[#64748B]">
                Classes: {(r.applicable_classes ?? []).join(", ")}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
