"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSearch,
  FolderCheck,
  History,
  Loader2,
  Mail,
  Printer,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import { SinglePageA4PrintForm } from "@/components/admissions/SinglePageA4PrintForm";
import { DEFAULT_DOCUMENT_REQUIREMENTS } from "@/lib/admissions/document-security";
import {
  FALLBACK_DISCLOSURE_INFO,
  FALLBACK_SCHOOL_SETTINGS,
} from "@/lib/fallback-data";
import type {
  AdmissionApplication,
  AdmissionApplicationDocument,
  AdmissionDecision,
  AdmissionFormStatus,
  AdmissionPaymentOrder,
  AdmissionVerificationAuditLog,
  ApplicationStatus,
  CopyReviewStatus,
  OriginalDocVerificationStatus,
  PhysicalVerificationStatus,
  PrincipalReviewStatus,
} from "@/lib/types";

type TabKey =
  | "student"
  | "parent"
  | "documents"
  | "verification"
  | "review"
  | "audit";

function formatStatusLabel(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export function AdminAdmissionDetailClient({
  application,
  documents,
  auditLogs,
  canDecide,
}: {
  application: AdmissionApplication;
  documents: AdmissionApplicationDocument[];
  paymentOrder?: AdmissionPaymentOrder | null;
  auditLogs: AdmissionVerificationAuditLog[];
  canDecide: boolean;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("student");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Per-document independent states
  const [copyNotes, setCopyNotes] = useState<Record<string, string>>({});
  const [localCopyStatuses, setLocalCopyStatuses] = useState<
    Record<string, CopyReviewStatus>
  >({});
  const [justAcceptedId, setJustAcceptedId] = useState<string | null>(null);
  const [copyActionMode, setCopyActionMode] = useState<
    Record<string, CopyReviewStatus | null>
  >({});
  const [origNotes, setOrigNotes] = useState<Record<string, string>>({});
  const [localOrigStatuses, setLocalOrigStatuses] = useState<
    Record<string, OriginalDocVerificationStatus>
  >({});
  const [justVerifiedOrigId, setJustVerifiedOrigId] = useState<string | null>(null);
  const [origActionMode, setOrigActionMode] = useState<
    Record<string, Exclude<OriginalDocVerificationStatus, "not_started"> | null>
  >({});
  const [discrepancyReasons, setDiscrepancyReasons] = useState<
    Record<string, string>
  >({});

  // School review & separate admission decision state
  const [formStatus, setFormStatus] = useState<AdmissionFormStatus>(
    application.form_status || "submitted"
  );
  const [physicalVerificationStatus, setPhysicalVerificationStatus] =
    useState<PhysicalVerificationStatus>(
      application.physical_verification_status || "pending"
    );
  const [applicationStatus, setApplicationStatus] = useState<ApplicationStatus>(
    application.status || "SUBMITTED"
  );
  const [principalReviewStatus, setPrincipalReviewStatus] =
    useState<PrincipalReviewStatus>(
      application.principal_review_status || "NOT_REQUIRED"
    );
  const [allottedClass, setAllottedClass] = useState(
    application.allotted_class || ""
  );
  const [allottedAdmissionNo, setAllottedAdmissionNo] = useState(
    application.allotted_admission_no || ""
  );
  const [savingPhysicalOverall, setSavingPhysicalOverall] = useState(false);
  const [clarificationMsg, setClarificationMsg] = useState(
    application.clarification_message || ""
  );
  const [admissionDecision, setAdmissionDecision] = useState<AdmissionDecision>(
    application.admission_decision || "not_decided"
  );
  const [decisionNotes, setDecisionNotes] = useState(
    application.admission_decision_notes || ""
  );
  const [savingReview, setSavingReview] = useState(false);

  const tabs: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: "student", label: "Student Details", icon: User },
    { key: "parent", label: "Parent / Guardian", icon: Users },
    { key: "documents", label: `Uploaded Documents (${documents.length})`, icon: FileSearch },
    { key: "verification", label: "Original Verification", icon: FolderCheck },
    { key: "review", label: "School Review", icon: ShieldCheck },
    { key: "audit", label: `Audit History (${auditLogs.length})`, icon: History },
  ];

  const handleDownloadSignedDoc = async (docId: string) => {
    setBusyId(docId);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/admissions/documents/${encodeURIComponent(docId)}/download`
      );
      const json = (await res.json().catch(() => null)) as {
        signedUrl?: string;
        error?: string;
      } | null;
      if (!res.ok || !json?.signedUrl) {
        setFeedback({ type: "err", text: json?.error || "Unable to open document." });
        return;
      }
      window.open(json.signedUrl, "_blank", "noopener,noreferrer");
    } catch {
      setFeedback({ type: "err", text: "Network error generating signed URL." });
    } finally {
      setBusyId(null);
      setOrigActionMode((prev) => ({ ...prev, [docId]: null }));
    }
  };

  const handleCopyReview = async (
    docId: string,
    status: Exclude<CopyReviewStatus, "upload_pending" | "uploaded">,
    fallbackExistingNote = ""
  ) => {
    setBusyId(docId);
    setCopyActionMode((prev) => ({ ...prev, [docId]: status }));
    setFeedback(null);
    const noteText = (copyNotes[docId] ?? fallbackExistingNote).trim();
    try {
      const res = await fetch(
        `/api/admin/admissions/${encodeURIComponent(application.id)}/verify-document`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            documentId: docId,
            mode: "COPY_REVIEW",
            copyReviewStatus: status,
            copyReviewNotes: noteText,
          }),
        }
      );
      const json = (await res.json().catch(() => null)) as {
        error?: string;
        emailSent?: boolean;
      } | null;
      if (!res.ok) {
        setFeedback({ type: "err", text: json?.error || "Update failed." });
      } else {
        setLocalCopyStatuses((prev) => ({ ...prev, [docId]: status }));
        if (status === "accepted") {
          setJustAcceptedId(docId);
          window.setTimeout(() => {
            setJustAcceptedId((cur) => (cur === docId ? null : cur));
          }, 1800);
          setFeedback({ type: "ok", text: "Document copy accepted." });
        } else {
          setFeedback({
            type: "ok",
            text: json?.emailSent
              ? "Replacement requested and formatted email sent to parent."
              : "Replacement requested (no parent email on file or SMTP not configured).",
          });
        }
        router.refresh();
      }
    } finally {
      setBusyId(null);
      setCopyActionMode((prev) => ({ ...prev, [docId]: null }));
    }
  };

  const handleOriginalVerification = async (
    docId: string,
    status: Exclude<OriginalDocVerificationStatus, "not_started">
  ) => {
    setBusyId(docId);
    setOrigActionMode((prev) => ({ ...prev, [docId]: status }));
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/admissions/${encodeURIComponent(application.id)}/verify-document`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            documentId: docId,
            mode: "ORIGINAL_VERIFICATION",
            originalPresented: status !== "pending",
            originalVerificationStatus: status,
            discrepancyReason: discrepancyReasons[docId] || "",
            physicalVerificationNotes: origNotes[docId] || "",
          }),
        }
      );
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setFeedback({ type: "err", text: json?.error || "Verification update failed." });
      } else {
        setLocalOrigStatuses((prev) => ({ ...prev, [docId]: status }));
        if (status === "verified") {
          setJustVerifiedOrigId(docId);
          window.setTimeout(() => {
            setJustVerifiedOrigId((cur) => (cur === docId ? null : cur));
          }, 1800);
        }
        setFeedback({ type: "ok", text: `Original document status updated to ${status}.` });
        router.refresh();
      }
    } finally {
      setBusyId(null);
      setOrigActionMode((prev) => ({ ...prev, [docId]: null }));
    }
  };

  const handleSaveOverallPhysicalStatus = async () => {
    setSavingPhysicalOverall(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/admissions/${encodeURIComponent(application.id)}/decision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            physicalVerificationStatus,
          }),
        }
      );
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setFeedback({ type: "err", text: json?.error || "Failed to update physical status." });
      } else {
        setFeedback({
          type: "ok",
          text: `Overall physical verification status updated to ${physicalVerificationStatus}.`,
        });
        router.refresh();
      }
    } finally {
      setSavingPhysicalOverall(false);
    }
  };

  const handleSaveSchoolReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingReview(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/admissions/${encodeURIComponent(application.id)}/decision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            formStatus: formStatus === "form_purchased" || formStatus === "draft" ? "submitted" : formStatus,
            physicalVerificationStatus,
            applicationStatus,
            principalReviewStatus,
            allottedClass,
            allottedAdmissionNo,
            clarificationMessage: clarificationMsg,
            admissionDecision: canDecide ? admissionDecision : undefined,
            admissionDecisionNotes: canDecide ? decisionNotes : undefined,
          }),
        }
      );
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setFeedback({ type: "err", text: json?.error || "Failed to save review." });
      } else {
        setFeedback({ type: "ok", text: "School review & status saved to audit log." });
        router.refresh();
      }
    } finally {
      setSavingReview(false);
    }
  };

  const applicableDocRequirements = DEFAULT_DOCUMENT_REQUIREMENTS.filter(
    (req) =>
      req.is_active &&
      req.applicable_classes.includes(application.applying_class)
  );

  return (
    <div className="space-y-6">
      <div className="no-print space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/admin/admissions"
            className="sps-btn inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[#1D4F91] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Admission Dashboard
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-[#102B52]">
            {application.student_name}{" "}
            <span className="font-mono text-base font-semibold text-[#1D4F91]">
              ({application.reference_no})
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {application.applying_class} • Session {application.academic_session}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-full border border-[#DBD5C9] bg-[#FAF8F4] px-3 py-1.5 text-[#102B52]">
            Form: {formatStatusLabel(formStatus)}
          </span>
          <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-amber-900">
            Physical Verification: {formatStatusLabel(physicalVerificationStatus)}
          </span>
          <span className="rounded-full border border-[#102B52] bg-[#102B52] px-3 py-1.5 text-white">
            Decision: {formatStatusLabel(admissionDecision)}
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#102B52] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1D4F91] cursor-pointer"
          >
            <Printer className="h-4 w-4 text-[#D9A441]" aria-hidden="true" />
            <span>Print Single-Page A4</span>
          </button>
        </div>
      </div>

      {feedback ? (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* 7 Separate Tabs */}
      <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap gap-1.5 border-b border-[#DBD5C9] pb-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`sps-btn inline-flex shrink-0 whitespace-nowrap min-h-11 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#102B52] text-white"
                  : "bg-[#FAF8F4] text-[#475569] border border-[#DBD5C9] hover:text-[#102B52]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Student Details */}
      {activeTab === "student" && (
        <section className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6">
          <h2 className="text-lg font-bold text-[#102B52] mb-4">Student Details</h2>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            <div><dt className="text-xs text-[#64748B]">Full Name</dt><dd className="font-semibold text-[#102B52]">{application.student_name}</dd></div>
            <div><dt className="text-xs text-[#64748B]">Date of Birth</dt><dd className="font-semibold text-[#102B52]">{application.date_of_birth}</dd></div>
            <div><dt className="text-xs text-[#64748B]">Gender</dt><dd className="font-semibold text-[#102B52]">{application.gender}</dd></div>
            <div><dt className="text-xs text-[#64748B]">Class Applied For</dt><dd className="font-semibold text-[#102B52]">{application.applying_class}</dd></div>
            <div><dt className="text-xs text-[#64748B]">Academic Session</dt><dd className="font-semibold text-[#102B52]">{application.academic_session}</dd></div>
            <div><dt className="text-xs text-[#64748B]">Nationality / Category</dt><dd className="text-[#102B52]">{application.nationality} / {application.social_category || "—"}</dd></div>
            <div><dt className="text-xs text-[#64748B]">Previous School / Board</dt><dd className="text-[#102B52]">{application.previous_school || "—"} ({application.previous_board || "—"})</dd></div>
            <div><dt className="text-xs text-[#64748B]">TC Status</dt><dd className="text-[#102B52]">{application.tc_status || "—"}</dd></div>
            <div><dt className="text-xs text-[#64748B]">Age Proof Alternative Requested</dt><dd className="text-[#102B52]">{application.age_proof_alternative_requested ? `Yes (${application.age_proof_alternative_note || "Office manual review"})` : "No"}</dd></div>
          </dl>
        </section>
      )}

      {/* Tab 2: Parent / Guardian Details */}
      {activeTab === "parent" && (
        <section className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6">
          <h2 className="text-lg font-bold text-[#102B52] mb-4">Parent &amp; Lawful Guardian Details</h2>
          <dl className="grid gap-4 sm:grid-cols-2 text-sm">
            <div><dt className="text-xs text-[#64748B]">Father&apos;s Name &amp; Occupation</dt><dd className="font-semibold text-[#102B52]">{application.father_name || "—"} ({application.father_occupation || "—"})</dd></div>
            <div><dt className="text-xs text-[#64748B]">Mother&apos;s Name &amp; Occupation</dt><dd className="font-semibold text-[#102B52]">{application.mother_name || "—"} ({application.mother_occupation || "—"})</dd></div>
            <div><dt className="text-xs text-[#64748B]">Lawful Guardian</dt><dd className="text-[#102B52]">{application.guardian_name || "—"} ({application.guardian_relationship || "—"})</dd></div>
            <div><dt className="text-xs text-[#64748B]">Primary / Alternate Mobile</dt><dd className="font-mono text-[#102B52]">+91 {application.primary_mobile} {application.alternate_mobile ? `/ +91 ${application.alternate_mobile}` : ""}</dd></div>
            <div><dt className="text-xs text-[#64748B]">Email</dt><dd className="text-[#102B52]">{application.email || "—"}</dd></div>
            <div><dt className="text-xs text-[#64748B]">Residential Address</dt><dd className="text-[#102B52]">{application.address_line}, {application.city}, {application.state} — {application.pin_code}</dd></div>
          </dl>
        </section>
      )}

      {/* Tab 3: Uploaded Documents (Independent Copy Review) */}
      {activeTab === "documents" && (
        <section className="space-y-4">
          {documents.length === 0 ? (
            <div className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 text-sm text-[#64748B]">
              No digital documents uploaded for this application.
            </div>
          ) : (
            documents.map((doc) => {
              const effectiveCopyStatus =
                localCopyStatuses[doc.id] ?? doc.copy_review_status ?? "uploaded";
              const isAccepted = effectiveCopyStatus === "accepted";
              const isReplacementRequested =
                effectiveCopyStatus === "replacement_requested";
              const isBusy = busyId === doc.id;
              const activeMode = copyActionMode[doc.id];

              return (
              <div
                key={doc.id}
                className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[#102B52]">
                      {doc.document_type}{" "}
                      <span className="font-normal text-xs text-[#64748B]">
                        ({doc.original_file_name || doc.storage_path})
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-[#475569]">
                      Copy Review Status:{" "}
                      <strong className="uppercase">{effectiveCopyStatus}</strong>{" "}
                      • Size: {doc.file_size_bytes ? `${(doc.file_size_bytes / 1024).toFixed(0)} KB` : "-"}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDownloadSignedDoc(doc.id)}
                    className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#DBD5C9] bg-white px-3.5 text-xs font-semibold text-[#102B52] hover:bg-[#EFECE4] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-[#1D4F91]" />
                    View Secure Copy
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-[1fr_auto] items-end">
                  <input
                    type="text"
                    value={copyNotes[doc.id] ?? doc.copy_review_notes ?? ""}
                    onChange={(e) =>
                      setCopyNotes((prev) => ({ ...prev, [doc.id]: e.target.value }))
                    }
                    placeholder="Copy review notes / replacement message for parent..."
                    className="min-h-11 rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52]"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void handleCopyReview(doc.id, "accepted", doc.copy_review_notes || "")
                      }
                      className={`sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-all cursor-pointer ${
                        isAccepted
                          ? "border border-emerald-600 bg-emerald-50 text-emerald-800"
                          : "bg-emerald-700 text-white hover:bg-emerald-600"
                      }`}
                    >
                      {isBusy && activeMode === "accepted" ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : isAccepted ? (
                        <CheckCircle2
                          className={`h-4 w-4 text-emerald-700 ${
                            justAcceptedId === doc.id ? "animate-success-pop" : ""
                          }`}
                          aria-hidden="true"
                        />
                      ) : null}
                      <span>{isAccepted ? "Accepted" : "Accept Copy"}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void handleCopyReview(
                          doc.id,
                          "replacement_requested",
                          doc.copy_review_notes || ""
                        )
                      }
                      className={`sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-all cursor-pointer ${
                        isReplacementRequested
                          ? "border-amber-600 bg-amber-100 text-amber-950"
                          : "border-amber-400 bg-amber-50 text-amber-950 hover:bg-amber-100"
                      }`}
                    >
                      {isBusy && activeMode === "replacement_requested" ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Mail className="h-3.5 w-3.5 text-amber-800" aria-hidden="true" />
                      )}
                      <span>
                        {isReplacementRequested ? "Replacement Requested" : "Request Replacement"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
              );
            })
          )}
        </section>
      )}

      {/* Tab 4: Original Physical Verification (Independent of Copy Review) */}
      {activeTab === "verification" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] p-4">
            <div className="min-w-[220px] flex-1">
              <label className="block text-xs font-bold text-[#102B52]">
                Overall Application Physical Verification Status
              </label>
              <select
                value={physicalVerificationStatus}
                onChange={(e) =>
                  setPhysicalVerificationStatus(
                    e.target.value as PhysicalVerificationStatus
                  )
                }
                className="mt-1.5 min-h-11 w-full max-w-xs rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm font-semibold text-[#102B52]"
              >
                <option value="not_started">not_started</option>
                <option value="pending">pending</option>
                <option value="partially_verified">partially_verified</option>
                <option value="verified">verified</option>
                <option value="discrepancy_found">discrepancy_found</option>
              </select>
            </div>
            <button
              type="button"
              disabled={savingPhysicalOverall}
              onClick={() => void handleSaveOverallPhysicalStatus()}
              className="sps-btn-primary inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#102B52] px-4 text-xs font-semibold text-white hover:bg-[#1D4F91] disabled:opacity-50 cursor-pointer"
            >
              {savingPhysicalOverall ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-[#D9A441]" aria-hidden="true" />
              )}
              <span>
                {savingPhysicalOverall ? "Updating…" : "Update Physical Status"}
              </span>
            </button>
          </div>

          {documents.length === 0 ? (
            <div className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 text-sm text-[#64748B]">
              No documents attached for physical verification.
            </div>
          ) : (
            documents.map((doc) => {
              const effOrigStatus =
                localOrigStatuses[doc.id] ??
                doc.original_verification_status ??
                "pending";
              const isOrigVerified = effOrigStatus === "verified";
              const isOrigDiscrepancy = effOrigStatus === "discrepancy_found";
              const isOrigBusy = busyId === doc.id;
              const activeOrigMode = origActionMode[doc.id];

              return (
              <div
                key={doc.id}
                className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#102B52]">
                      Original {doc.document_type}
                    </div>
                    <div className="text-xs text-[#475569]">
                      Physical Status:{" "}
                      <strong className="uppercase">{effOrigStatus}</strong>{" "}
                      • Presented: {doc.original_presented || isOrigVerified ? "Yes" : "No"}
                      {doc.physical_verified_at
                        ? ` • Last verified: ${new Date(doc.physical_verified_at).toLocaleString("en-IN")}`
                        : ""}
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={origNotes[doc.id] ?? doc.physical_verification_notes ?? ""}
                    onChange={(e) =>
                      setOrigNotes((prev) => ({ ...prev, [doc.id]: e.target.value }))
                    }
                    placeholder="Physical verification remarks..."
                    className="min-h-11 rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52]"
                  />
                  <input
                    type="text"
                    value={discrepancyReasons[doc.id] ?? doc.discrepancy_reason ?? ""}
                    onChange={(e) =>
                      setDiscrepancyReasons((prev) => ({
                        ...prev,
                        [doc.id]: e.target.value,
                      }))
                    }
                    placeholder="Discrepancy reason (if any)..."
                    className="min-h-11 rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52]"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isOrigBusy}
                    onClick={() => void handleOriginalVerification(doc.id, "verified")}
                    className={`sps-btn min-h-11 inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer ${
                      isOrigVerified
                        ? "border border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "bg-[#102B52] text-white hover:bg-[#1D4F91]"
                    }`}
                  >
                    {isOrigBusy && activeOrigMode === "verified" ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <CheckCircle2
                        className={`h-4 w-4 ${
                          isOrigVerified ? "text-emerald-700" : "text-[#D9A441]"
                        } ${justVerifiedOrigId === doc.id ? "animate-success-pop" : ""}`}
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {isOrigVerified
                        ? "Physically Verified"
                        : "Mark Original Physically Verified"}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={isOrigBusy}
                    onClick={() =>
                      void handleOriginalVerification(doc.id, "discrepancy_found")
                    }
                    className={`sps-btn min-h-11 inline-flex items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold disabled:opacity-50 cursor-pointer ${
                      isOrigDiscrepancy
                        ? "border-red-500 bg-red-100 text-red-950"
                        : "border-red-300 bg-red-50 text-red-900 hover:bg-red-100"
                    }`}
                  >
                    {isOrigBusy && activeOrigMode === "discrepancy_found" ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : null}
                    <span>Record Discrepancy</span>
                  </button>
                  <button
                    type="button"
                    disabled={isOrigBusy || effOrigStatus === "pending"}
                    onClick={() => void handleOriginalVerification(doc.id, "pending")}
                    className="sps-btn min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-[#DBD5C9] bg-white px-4 text-xs font-semibold text-[#475569] hover:bg-[#EFECE4] disabled:opacity-50 cursor-pointer"
                  >
                    {isOrigBusy && activeOrigMode === "pending" ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : null}
                    <span>Reset to Pending</span>
                  </button>
                </div>
              </div>
              );
            })
          )}
        </section>
      )}

      {/* Tab 5: School Review & Independent Admission Decision */}
      {activeTab === "review" && (
        <section className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6">
          <h2 className="text-lg font-bold text-[#102B52] mb-4">
            School Review &amp; Independent Admission Decision
          </h2>
          <form onSubmit={handleSaveSchoolReview} className="space-y-4 max-w-2xl">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-[#102B52]">
                  Application Workflow Status
                </label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as AdmissionFormStatus)}
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52]"
                >
                  <option value="submitted">submitted</option>
                  <option value="under_school_review">under_school_review</option>
                  <option value="clarification_required">clarification_required</option>
                  <option value="application_closed">application_closed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#102B52]">
                  Physical Verification Status
                </label>
                <select
                  value={physicalVerificationStatus}
                  onChange={(e) =>
                    setPhysicalVerificationStatus(
                      e.target.value as PhysicalVerificationStatus
                    )
                  }
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52]"
                >
                  <option value="not_started">not_started</option>
                  <option value="pending">pending</option>
                  <option value="partially_verified">partially_verified</option>
                  <option value="verified">verified</option>
                  <option value="discrepancy_found">discrepancy_found</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#102B52]">
                  School Admission Decision (Separate)
                </label>
                <select
                  disabled={!canDecide}
                  value={admissionDecision}
                  onChange={(e) =>
                    setAdmissionDecision(e.target.value as AdmissionDecision)
                  }
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52] disabled:bg-[#EFECE4]"
                >
                  <option value="not_decided">not_decided</option>
                  <option value="approved">approved</option>
                  <option value="not_approved">not_approved</option>
                  <option value="waitlisted">waitlisted</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#102B52]">
                  Overall Application Status
                </label>
                <select
                  value={applicationStatus}
                  onChange={(e) =>
                    setApplicationStatus(e.target.value as ApplicationStatus)
                  }
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52]"
                >
                  <option value="SUBMITTED">SUBMITTED</option>
                  <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                  <option value="DOCS_VERIFIED">DOCS_VERIFIED</option>
                  <option value="ADMITTED">ADMITTED</option>
                  <option value="WAITLISTED">WAITLISTED</option>
                  <option value="WITHDRAWN">WITHDRAWN</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#102B52]">
                  Principal Eligibility Review
                </label>
                <select
                  value={principalReviewStatus}
                  onChange={(e) =>
                    setPrincipalReviewStatus(
                      e.target.value as PrincipalReviewStatus
                    )
                  }
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52]"
                >
                  <option value="NOT_REQUIRED">NOT_REQUIRED</option>
                  <option value="PENDING_REVIEW">PENDING_REVIEW</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="DECLINED">DECLINED</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#102B52]">
                  Allotted Class &amp; Admission No. (Optional)
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={allottedClass}
                    onChange={(e) => setAllottedClass(e.target.value)}
                    placeholder="Class (e.g. LKG-A)"
                    className="min-h-11 w-full rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52]"
                  />
                  <input
                    type="text"
                    value={allottedAdmissionNo}
                    onChange={(e) => setAllottedAdmissionNo(e.target.value)}
                    placeholder="Admission No."
                    className="min-h-11 w-full rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52]"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#102B52]">
                Clarification Request Message (if clarification_required)
              </label>
              <textarea
                rows={2}
                value={clarificationMsg}
                onChange={(e) => setClarificationMsg(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DBD5C9] bg-white p-3 text-sm text-[#102B52]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#102B52]">
                Admission Decision / Review Notes
              </label>
              <textarea
                rows={3}
                value={decisionNotes}
                onChange={(e) => setDecisionNotes(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DBD5C9] bg-white p-3 text-sm text-[#102B52]"
              />
            </div>

            <button
              type="submit"
              disabled={savingReview}
              className="sps-btn-primary min-h-11 rounded-xl bg-[#102B52] px-5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {savingReview ? "Saving…" : "Save School Review & Decision"}
            </button>
          </form>
        </section>
      )}

      {/* Tab 7: Audit History */}
      {activeTab === "audit" && (
        <section className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 space-y-3">
          <h2 className="text-lg font-bold text-[#102B52]">
            Verification &amp; Decision Audit History
          </h2>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-[#64748B]">No verification audit entries yet.</p>
          ) : (
            <ol className="space-y-3 border-l-2 border-[#D9A441] pl-4">
              {auditLogs.map((log) => (
                <li key={log.id} className="space-y-0.5">
                  <div className="text-xs text-[#64748B]">
                    {new Date(log.created_at).toLocaleString("en-IN")} • {log.actor_role}
                  </div>
                  <div className="text-sm font-semibold text-[#102B52]">
                    {log.action}{" "}
                    {log.new_value ? `(${log.old_value || "-"} → ${log.new_value})` : ""}
                  </div>
                  {log.notes ? (
                    <div className="text-xs text-[#475569]">{log.notes}</div>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
      </div>

      <SinglePageA4PrintForm
        schoolName={FALLBACK_SCHOOL_SETTINGS.school_name}
        logoUrl={FALLBACK_SCHOOL_SETTINGS.logo_url}
        establishedYear={FALLBACK_SCHOOL_SETTINGS.established_year}
        addressLine={FALLBACK_SCHOOL_SETTINGS.address_line}
        affiliationNo={FALLBACK_DISCLOSURE_INFO.affiliation_no}
        schoolCode={FALLBACK_DISCLOSURE_INFO.school_code}
        activeSession={application.academic_session}
        referenceNo={application.reference_no}
        applyingClass={application.applying_class}
        studentName={application.student_name}
        dateOfBirth={application.date_of_birth}
        gender={application.gender}
        socialCategory={application.social_category || ""}
        nationality={application.nationality || ""}
        motherTongue={application.mother_tongue || ""}
        bloodGroup={application.blood_group || ""}
        requiresSupport={Boolean(application.requires_accessibility_support)}
        fatherName={application.father_name || ""}
        fatherOccupation={application.father_occupation || ""}
        motherName={application.mother_name || ""}
        motherOccupation={application.mother_occupation || ""}
        guardianName={application.guardian_name || ""}
        guardianRelationship={application.guardian_relationship || ""}
        primaryMobile={application.primary_mobile || ""}
        alternateMobile={application.alternate_mobile || ""}
        email={application.email || ""}
        address={application.address_line || ""}
        city={application.city || ""}
        stateName={application.state || ""}
        pinCode={application.pin_code || ""}
        previousSchool={application.previous_school || ""}
        previousSchoolAddress=""
        previousSchoolRecognition=""
        previousBoard={application.previous_board || ""}
        lastClassAttended={application.last_class_attended || ""}
        lastClassPassed=""
        previousAcademicSession=""
        previousResultSummary=""
        yearOfPassing={application.year_of_passing || ""}
        tcStatus={application.tc_status || ""}
        tcNumber=""
        tcIssueDate=""
        transferReason={application.rule_7_3_transfer_reason || ""}
        previousBoardRegNo={application.previous_board_reg_no || ""}
        rule73Reason={application.rule_7_3_transfer_reason || ""}
        mediaPublicityConsent={Boolean(application.media_publicity_consent)}
        documentRequirements={applicableDocRequirements}
      />
    </div>
  );
}
