"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  Eye,
  Printer,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import type { AdmissionDashboardStats } from "@/app/admin/admissions/page";
import { SinglePageA4PrintForm } from "@/components/admissions/SinglePageA4PrintForm";
import { DEFAULT_DOCUMENT_REQUIREMENTS } from "@/lib/admissions/document-security";
import { buildSafeCsv } from "@/lib/csv";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import {
  ALLOWED_CLASSES,
  type AdmissionApplication,
  type ApplicationStatus,
  type DisclosureInfo,
  type PrincipalReviewStatus,
  type SchoolSettings,
} from "@/lib/types";

const APPLICATION_STATUSES: ApplicationStatus[] = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "DOCS_VERIFIED",
  "ADMITTED",
  "WAITLISTED",
  "WITHDRAWN",
];

const PRINCIPAL_STATUSES: PrincipalReviewStatus[] = [
  "NOT_REQUIRED",
  "PENDING_REVIEW",
  "APPROVED",
  "DECLINED",
];

export function AdminAdmissionsClient({
  initialApplications,
  settings,
  disclosure,
  dashboardStats,
}: {
  initialApplications: AdmissionApplication[];
  settings: SchoolSettings;
  disclosure: DisclosureInfo;
  dashboardStats?: AdmissionDashboardStats;
}) {
  const [applications, setApplications] =
    useState<AdmissionApplication[]>(initialApplications);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | ApplicationStatus>(
    "ALL"
  );
  const [classFilter, setClassFilter] = useState<string>("ALL");
  const [selectedApp, setSelectedApp] = useState<AdmissionApplication | null>(
    null
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [feedbackError, setFeedbackError] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter !== "ALL" && app.status !== statusFilter) return false;
      if (classFilter !== "ALL" && app.applying_class !== classFilter)
        return false;
      if (!q) return true;
      return (
        app.reference_no.toLowerCase().includes(q) ||
        app.student_name.toLowerCase().includes(q) ||
        app.father_name.toLowerCase().includes(q) ||
        app.mother_name.toLowerCase().includes(q) ||
        app.guardian_name.toLowerCase().includes(q) ||
        app.primary_mobile.includes(q)
      );
    });
  }, [applications, searchQuery, statusFilter, classFilter]);

  const updateApplication = async (
    id: string,
    updates: Partial<AdmissionApplication>
  ) => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFeedbackError(true);
      setFeedback("Supabase client unavailable.");
      return;
    }
    setSavingId(id);
    setFeedback("");
    setFeedbackError(false);

    const { data, error } = await supabase
      .from("admission_applications")
      .update(updates)
      .eq("id", id)
      .select("id")
      .maybeSingle();

    setSavingId(null);

    if (error || !data) {
      setFeedbackError(true);
      setFeedback(
        error
          ? `Update failed: ${error.message}`
          : "Application update failed (check MFA / permissions)."
      );
      return;
    }

    setApplications((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...updates } : row))
    );
    if (selectedApp?.id === id) {
      setSelectedApp((prev) => (prev ? { ...prev, ...updates } : prev));
    }
    setFeedbackError(false);
    setFeedback("Application updated.");
  };

  const exportCsv = () => {
    const headers = [
      "Reference No",
      "Session",
      "Class",
      "Student Name",
      "DOB",
      "Gender",
      "Father",
      "Mother",
      "Guardian",
      "Primary Mobile",
      "Email",
      "City",
      "PIN",
      "Previous School",
      "TC Status",
      "Rule 7.3 Principal Review",
      "DPDP Office Consent",
      "Status",
      "Admin Notes",
      "Submitted At",
    ];
    const body = buildSafeCsv(
      headers,
      filtered.map((a) => [
        a.reference_no,
        a.academic_session,
        a.applying_class,
        a.student_name,
        a.date_of_birth,
        a.gender,
        a.father_name,
        a.mother_name,
        a.guardian_name,
        a.primary_mobile,
        a.email,
        a.city,
        a.pin_code,
        a.previous_school,
        a.tc_status,
        a.principal_review_status,
        a.office_verifiable_consent_status,
        a.status,
        a.admin_notes,
        a.created_at,
      ])
    );

    const blob = new Blob([`\uFEFF${body}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sigma-admission-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#102B52]">
            Admission Applications ({applications.length})
          </h1>
          <p className="text-sm text-[#4A586E]">
            MFA-protected CBSE &amp; Odisha aligned student applications, Class X
            Rule 7.3 Principal review, and office document verification.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="sps-btn sps-btn-primary inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#102B52] px-4 py-2 text-xs font-bold text-white hover:bg-[#1D4F91] cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV ({filtered.length})</span>
        </button>
      </div>

      {dashboardStats ? (
        <div className="no-print space-y-3">
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { label: "Total Applications", val: applications.length, href: "/admin/admissions/submitted" },
              { label: "Submitted Applications", val: dashboardStats.formsSubmitted, href: "/admin/admissions/submitted" },
              { label: "Incomplete Drafts", val: dashboardStats.incompleteForms, href: "/admin/admissions/purchased" },
              { label: "Docs Awaiting Review", val: dashboardStats.docsAwaitingReview, href: "/admin/admissions/documents" },
              { label: "Original Docs Pending", val: dashboardStats.origVerificationPending, href: "/admin/admissions/verification" },
              { label: "Original Docs Verified", val: dashboardStats.origVerificationCompleted, href: "/admin/admissions/verification" },
              { label: "Eligibility Review Pending", val: dashboardStats.eligibilityReviewPending, href: "/admin/admissions/submitted" },
              { label: "Awaiting Principal Review", val: dashboardStats.awaitingPrincipalReview, href: "/admin/admissions/submitted" },
              { label: "Approved Applications", val: dashboardStats.approvedApplications, href: "/admin/admissions/decisions" },
              { label: "Rejected Applications", val: dashboardStats.rejectedApplications, href: "/admin/admissions/decisions" },
            ].map((card) => (
              <Link
                key={card.label}
                href={card.href}
                className="rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] p-3.5 hover:border-[#102B52] transition-colors"
              >
                <div className="text-[11px] font-semibold text-[#4A586E]">{card.label}</div>
                <div className="mt-1 text-xl font-bold text-[#102B52]">{card.val}</div>
              </Link>
            ))}
          </div>
          {dashboardStats.classCounts.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] px-3.5 py-2.5 text-xs">
              <span className="font-bold text-[#102B52]">Class-wise Counts:</span>
              {dashboardStats.classCounts.map((c) => (
                <span
                  key={c.className}
                  className="rounded-full border border-[#B3AA96] bg-[#EFECE4] px-2.5 py-0.5 font-semibold text-[#102B52]"
                >
                  {c.className}: {c.count}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Filters */}
      <div className="no-print grid gap-3 sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ref no, student, parent, mobile..."
            aria-label="Search admission applications"
            className="min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] pl-9 pr-3 text-base sm:text-sm"
          />
        </div>
        <div className="sm:col-span-3">
          <select
            aria-label="Filter by class"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 text-base sm:text-sm font-medium text-[#102B52]"
          >
            <option value="ALL">All Classes</option>
            {ALLOWED_CLASSES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-3">
          <select
            aria-label="Filter by application status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "ALL" | ApplicationStatus)
            }
            className="min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 text-base sm:text-sm font-medium text-[#102B52]"
          >
            <option value="ALL">All Statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {feedback && (
        <p
          role={feedbackError ? "alert" : "status"}
          className={`no-print text-xs font-semibold ${
            feedbackError ? "text-red-700" : "text-[#1D4F91]"
          }`}
        >
          {feedback}
        </p>
      )}

      {/* Mobile Cards (< md) */}
      <div className="no-print space-y-3 md:hidden">
        {filtered.length > 0 ? (
          filtered.map((app) => (
            <div
              key={app.id}
              className="rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-[#1D4F91]">
                    {app.reference_no}
                  </span>
                  <h2 className="font-heading text-base font-bold text-[#102B52]">
                    <Link
                      href={`/admin/admissions/${app.id}`}
                      className="hover:text-[#1D4F91] hover:underline"
                    >
                      {app.student_name} — {app.applying_class}
                    </Link>
                  </h2>
                  <p className="text-xs text-[#2B384A]">
                    Parent/Guardian:{" "}
                    <Link
                      href={`/admin/admissions/${app.id}`}
                      className="font-semibold text-[#102B52] hover:text-[#1D4F91] hover:underline"
                    >
                      {app.father_name || app.mother_name || app.guardian_name}
                    </Link>{" "}
                    • +91 {app.primary_mobile}
                  </p>
                </div>
                {app.principal_review_required && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                    Rule 7.3
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <select
                  aria-label={`Status for ${app.reference_no}`}
                  value={app.status}
                  disabled={savingId === app.id}
                  onChange={(e) =>
                    updateApplication(app.id, {
                      status: e.target.value as ApplicationStatus,
                    })
                  }
                  className="min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 text-base font-semibold text-[#102B52]"
                >
                  {APPLICATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/admissions/${app.id}`}
                    className="sps-btn inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#102B52] px-4 py-2 text-xs font-bold text-white whitespace-nowrap"
                  >
                    <Eye className="h-4 w-4 shrink-0" />
                    <span>Open 7-Tab Review</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSelectedApp(app)}
                    className="sps-btn inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#9E947E] bg-white px-4 py-2 text-xs font-bold text-[#102B52] hover:bg-[#EFECE4] cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="h-4 w-4 shrink-0 text-[#1D4F91]" />
                    <span>Quick Print</span>
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-6 text-center text-sm text-[#4A586E]">
            No admission applications match your filters.
          </div>
        )}
      </div>

      {/* Desktop Table (md+) */}
      <div className="no-print hidden md:block overflow-x-auto rounded-xl border border-[#B3AA96] bg-[#FAF8F4]">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#B3AA96] bg-[#102B52] text-white">
              <th className="px-4 py-3 font-bold">Ref No</th>
              <th className="px-4 py-3 font-bold">Student &amp; Class</th>
              <th className="px-4 py-3 font-bold">Parent / Contact</th>
              <th className="px-4 py-3 font-bold">Principal Review</th>
              <th className="px-4 py-3 font-bold">Status</th>
              <th className="px-4 py-3 font-bold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DBD5C9]">
            {filtered.map((app) => (
              <tr key={app.id} className="hover:bg-[#EFECE4]/60">
                <td className="px-4 py-3 font-mono font-bold text-[#1D4F91]">
                  {app.reference_no}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/admissions/${app.id}`}
                    className="font-bold text-[#102B52] hover:text-[#1D4F91] hover:underline"
                  >
                    {app.student_name}
                  </Link>
                  <div className="text-[#4A586E]">
                    {app.applying_class} • DOB {app.date_of_birth}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/admissions/${app.id}`}
                    className="font-medium text-[#102B52] hover:text-[#1D4F91] hover:underline"
                  >
                    {app.father_name || app.mother_name || app.guardian_name}
                  </Link>
                  <div className="text-[#4A586E]">+91 {app.primary_mobile}</div>
                </td>
                <td className="px-4 py-3">
                  {app.principal_review_required ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                      <ShieldAlert className="h-3 w-3" />
                      {app.principal_review_status}
                    </span>
                  ) : (
                    <span className="text-[#4A586E]">Not required</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <select
                    aria-label={`Status for ${app.reference_no}`}
                    value={app.status}
                    disabled={savingId === app.id}
                    onChange={(e) =>
                      updateApplication(app.id, {
                        status: e.target.value as ApplicationStatus,
                      })
                    }
                    className="min-h-9 rounded-lg border border-[#9E947E] bg-[#E4DDD0] px-2 py-1 font-semibold text-[#102B52]"
                  >
                    {APPLICATION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Link
                      href={`/admin/admissions/${app.id}`}
                      className="sps-btn inline-flex min-h-9 items-center gap-1 rounded-lg bg-[#102B52] px-3 py-1.5 font-bold text-white hover:bg-[#1D4F91]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Open</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setSelectedApp(app)}
                      className="sps-btn inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#9E947E] bg-white px-2.5 py-1.5 font-bold text-[#102B52] hover:bg-[#EFECE4] cursor-pointer"
                    >
                      <span>Quick Print</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Application Detail & Print Modal */}
      {selectedApp && (
        <>
          <div
            className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={`Review ${selectedApp.reference_no}`}
          >
            <div className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-2xl border-2 border-[#102B52] bg-[#FAF8F4] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-[#B3AA96] pb-3">
                <div>
                  <span className="font-mono text-xs font-bold text-[#1D4F91]">
                    {selectedApp.reference_no}
                  </span>
                  <h2 className="font-heading text-lg font-bold text-[#102B52]">
                    {selectedApp.student_name} — {selectedApp.applying_class}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="sps-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#102B52] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <Printer className="h-4 w-4 text-[#D9A441]" />
                    <span>Print A4</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedApp(null)}
                    aria-label="Close review modal"
                    className="sps-btn-icon inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#9E947E] text-[#102B52] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 text-xs border border-[#B3AA96] rounded-xl p-4 bg-white">
              <div><strong>Session:</strong> {selectedApp.academic_session}</div>
              <div><strong>Class:</strong> {selectedApp.applying_class}</div>
              <div><strong>DOB:</strong> {selectedApp.date_of_birth}</div>
              <div><strong>Gender / Nationality:</strong> {selectedApp.gender} / {selectedApp.nationality}</div>
              <div><strong>Father:</strong> {selectedApp.father_name || "—"}</div>
              <div><strong>Mother:</strong> {selectedApp.mother_name || "—"}</div>
              {selectedApp.guardian_name && (
                <div className="sm:col-span-2">
                  <strong>Guardian:</strong> {selectedApp.guardian_name} (
                  {selectedApp.guardian_relationship})
                </div>
              )}
              <div><strong>Primary Mobile:</strong> +91 {selectedApp.primary_mobile}</div>
              <div><strong>Email:</strong> {selectedApp.email || "—"}</div>
              <div className="sm:col-span-2">
                <strong>Address:</strong> {selectedApp.address_line}, {selectedApp.city},{" "}
                {selectedApp.state} — {selectedApp.pin_code}
              </div>
              {selectedApp.requires_accessibility_support && (
                <div className="sm:col-span-2 rounded-lg bg-blue-50 p-2.5 text-blue-950">
                  <strong>Private Accessibility / Learning Support Note:</strong>{" "}
                  {selectedApp.accessibility_support_notes || "Requested (no note)"}
                </div>
              )}
              {selectedApp.previous_school && (
                <div className="sm:col-span-2">
                  <strong>Previous School:</strong> {selectedApp.previous_school} (
                  {selectedApp.previous_board}) • TC: {selectedApp.tc_status}
                </div>
              )}
            </div>

            {selectedApp.principal_review_required && (
              <div className="no-print rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2 text-xs">
                <p className="font-bold text-amber-950">
                  CBSE Rule 7.3 — Class X Principal Eligibility Review
                </p>
                <p className="text-amber-900">
                  <strong>Transfer Reason:</strong>{" "}
                  {selectedApp.rule_7_3_transfer_reason || "—"}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <select
                    aria-label="Principal review status"
                    value={selectedApp.principal_review_status}
                    onChange={(e) =>
                      updateApplication(selectedApp.id, {
                        principal_review_status: e.target
                          .value as PrincipalReviewStatus,
                        principal_reviewed_at: new Date().toISOString(),
                      })
                    }
                    className="min-h-10 rounded-lg border border-amber-400 bg-white px-3 text-xs font-bold"
                  >
                    {PRINCIPAL_STATUSES.map((ps) => (
                      <option key={ps} value={ps}>
                        {ps}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DBD5C9] bg-[#EFECE4] p-3.5 text-xs">
              <div>
                <strong>DPDP Verifiable Parental Consent:</strong>{" "}
                {selectedApp.office_verifiable_consent_status}
              </div>
              {selectedApp.office_verifiable_consent_status !==
                "VERIFIED_AT_OFFICE" && (
                <button
                  type="button"
                  onClick={() =>
                    updateApplication(selectedApp.id, {
                      office_verifiable_consent_status: "VERIFIED_AT_OFFICE",
                    })
                  }
                  className="sps-btn inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 font-bold text-white cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Mark Office ID Verified</span>
                </button>
              )}
            </div>

            <div className="no-print space-y-2">
              <label
                htmlFor="adm_admin_notes"
                className="block text-xs font-bold text-[#102B52]"
              >
                Office Verification Notes
              </label>
              <textarea
                id="adm_admin_notes"
                rows={2}
                value={selectedApp.admin_notes}
                onChange={(e) =>
                  setSelectedApp({ ...selectedApp, admin_notes: e.target.value })
                }
                className="min-h-11 w-full rounded-xl border border-[#9E947E] bg-white px-3 py-2 text-base sm:text-sm"
              />
              <button
                type="button"
                disabled={savingId === selectedApp.id}
                onClick={() =>
                  updateApplication(selectedApp.id, {
                    admin_notes: selectedApp.admin_notes,
                  })
                }
                className="sps-btn sps-btn-primary min-h-11 rounded-xl bg-[#102B52] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Save Notes
              </button>
              </div>
            </div>
          </div>

          <SinglePageA4PrintForm
            schoolName={settings.school_name}
            logoUrl={settings.logo_url || "/school-assets/logo.jpg"}
            establishedYear={settings.established_year || 1994}
            addressLine={settings.address_line}
            affiliationNo={disclosure.affiliation_no}
            schoolCode={disclosure.school_code}
            activeSession={selectedApp.academic_session}
            referenceNo={selectedApp.reference_no}
            applyingClass={selectedApp.applying_class}
            studentName={selectedApp.student_name}
            dateOfBirth={selectedApp.date_of_birth}
            gender={selectedApp.gender}
            socialCategory={selectedApp.social_category || ""}
            nationality={selectedApp.nationality || ""}
            motherTongue={selectedApp.mother_tongue || ""}
            bloodGroup={selectedApp.blood_group || ""}
            requiresSupport={Boolean(selectedApp.requires_accessibility_support)}
            fatherName={selectedApp.father_name || ""}
            fatherOccupation={selectedApp.father_occupation || ""}
            motherName={selectedApp.mother_name || ""}
            motherOccupation={selectedApp.mother_occupation || ""}
            guardianName={selectedApp.guardian_name || ""}
            guardianRelationship={selectedApp.guardian_relationship || ""}
            primaryMobile={selectedApp.primary_mobile || ""}
            alternateMobile={selectedApp.alternate_mobile || ""}
            email={selectedApp.email || ""}
            address={selectedApp.address_line || ""}
            city={selectedApp.city || ""}
            stateName={selectedApp.state || ""}
            pinCode={selectedApp.pin_code || ""}
            previousSchool={selectedApp.previous_school || ""}
            previousSchoolAddress=""
            previousSchoolRecognition=""
            previousBoard={selectedApp.previous_board || ""}
            lastClassAttended={selectedApp.last_class_attended || ""}
            lastClassPassed=""
            previousAcademicSession=""
            previousResultSummary=""
            yearOfPassing={selectedApp.year_of_passing || ""}
            tcStatus={selectedApp.tc_status || ""}
            tcNumber=""
            tcIssueDate=""
            transferReason={selectedApp.rule_7_3_transfer_reason || ""}
            previousBoardRegNo={selectedApp.previous_board_reg_no || ""}
            rule73Reason={selectedApp.rule_7_3_transfer_reason || ""}
            mediaPublicityConsent={Boolean(selectedApp.media_publicity_consent)}
            documentRequirements={DEFAULT_DOCUMENT_REQUIREMENTS.filter(
              (req) =>
                req.is_active &&
                req.applicable_classes.includes(selectedApp.applying_class)
            )}
          />
        </>
      )}
    </div>
  );
}
