import Link from "next/link";
import { redirect } from "next/navigation";
import { FileSearch } from "lucide-react";
import { AdminDocViewButton } from "@/components/AdminDocViewButton";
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

      <div className="hidden md:block overflow-x-auto rounded-xl border border-[#DBD5C9] bg-[#FAF8F4]">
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
                    {formatStatusLabel(d.document_type)}
                  </td>
                  <td className="px-4 py-3">
                    {d.original_file_name || "-"}{" "}
                    <span className="text-[#64748B]">
                      ({d.file_size_bytes ? `${(d.file_size_bytes / 1024).toFixed(0)} KB` : "-"})
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    {formatStatusLabel(d.copy_review_status)}
                  </td>
                  <td className="px-4 py-3 font-semibold text-amber-800">
                    {formatStatusLabel(d.original_verification_status)}
                  </td>
                  <td className="px-4 py-3 text-[#64748B]">
                    {new Date(d.created_at).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {d.application_id ? (
                      <Link
                        href={`/admin/admissions/${d.application_id}`}
                        className="sps-btn inline-flex min-h-11 items-center justify-center rounded-lg bg-[#102B52] px-3 py-2 font-semibold text-white whitespace-nowrap"
                      >
                        Review in Application
                      </Link>
                    ) : (
                      <div className="inline-flex flex-col items-end gap-1">
                        <span className="text-[11px] font-medium text-[#64748B]">
                          Draft upload
                        </span>
                        <AdminDocViewButton docId={d.id} />
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {(docs ?? []).length === 0 ? (
          <div className="rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] px-4 py-8 text-center text-xs text-[#64748B]">
            No uploaded documents yet.
          </div>
        ) : (
          (docs ?? []).map((d) => (
            <div
              key={d.id}
              className="space-y-3 rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] p-4 text-xs"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#102B52]">
                    {formatStatusLabel(d.document_type)}
                  </span>
                  {!d.application_id && (
                    <span className="rounded-full bg-[#EFECE4] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569]">
                      Draft upload
                    </span>
                  )}
                </div>
                <div className="break-all text-[#475569]">
                  {d.original_file_name || "-"}{" "}
                  <span className="text-[#64748B]">
                    ({d.file_size_bytes ? `${(d.file_size_bytes / 1024).toFixed(0)} KB` : "-"})
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-[#DBD5C9] pt-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-[#64748B]">
                    Copy Review
                  </div>
                  <div className="font-semibold text-[#102B52]">
                    {formatStatusLabel(d.copy_review_status)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-[#64748B]">
                    Original Status
                  </div>
                  <div className="font-semibold text-amber-800">
                    {formatStatusLabel(d.original_verification_status)}
                  </div>
                </div>
                <div className="col-span-2">
                  <div className="text-[11px] uppercase tracking-wide text-[#64748B]">
                    Uploaded
                  </div>
                  <div className="text-[#475569]">
                    {new Date(d.created_at).toLocaleDateString("en-IN")}
                  </div>
                </div>
              </div>

              {d.application_id ? (
                <Link
                  href={`/admin/admissions/${d.application_id}`}
                  className="sps-btn inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-[#102B52] px-4 py-2.5 text-xs font-semibold text-white"
                >
                  Review in Application
                </Link>
              ) : (
                <AdminDocViewButton docId={d.id} fullWidth />
              )}
            </div>
          ))
        )}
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
