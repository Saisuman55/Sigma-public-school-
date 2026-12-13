"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  FileSearch,
  FolderCheck,
  History,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import type {
  AdmissionApplication,
  AdmissionApplicationDocument,
  AdmissionDecision,
  AdmissionFormStatus,
  AdmissionPaymentOrder,
  AdmissionVerificationAuditLog,
  CopyReviewStatus,
  OriginalDocVerificationStatus,
} from "@/lib/types";

type TabKey =
  | "student"
  | "parent"
  | "documents"
  | "verification"
  | "payment"
  | "review"
  | "audit";

export function AdminAdmissionDetailClient({
  application,
  documents,
  paymentOrder,
  auditLogs,
  canDecide,
}: {
  application: AdmissionApplication;
  documents: AdmissionApplicationDocument[];
  paymentOrder: AdmissionPaymentOrder | null;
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
  const [origNotes, setOrigNotes] = useState<Record<string, string>>({});
  const [discrepancyReasons, setDiscrepancyReasons] = useState<
    Record<string, string>
  >({});

  // School review & separate admission decision state
  const [formStatus, setFormStatus] = useState<AdmissionFormStatus>(
    application.form_status || "submitted"
  );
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
    { key: "payment", label: "Payment / Form Purchase", icon: CreditCard },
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
    }
  };

  const handleCopyReview = async (
    docId: string,
    status: Exclude<CopyReviewStatus, "upload_pending" | "uploaded">
  ) => {
    setBusyId(docId);
    setFeedback(null);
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
            copyReviewNotes: copyNotes[docId] || "",
          }),
        }
      );
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setFeedback({ type: "err", text: json?.error || "Update failed." });
      } else {
        setFeedback({ type: "ok", text: `Uploaded copy marked ${status}.` });
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleOriginalVerification = async (
    docId: string,
    status: Exclude<OriginalDocVerificationStatus, "not_started">
  ) => {
    setBusyId(docId);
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
        setFeedback({ type: "ok", text: `Original document status updated to ${status}.` });
        router.refresh();
      }
    } finally {
      setBusyId(null);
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

  return (
    <div className="space-y-6">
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

        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <span className="rounded-full border border-[#DBD5C9] bg-[#FAF8F4] px-3 py-1.5 text-[#102B52]">
            Form: {application.form_status || "submitted"}
          </span>
          <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-amber-900">
            Physical Verification: {application.physical_verification_status || "pending"}
          </span>
          <span className="rounded-full border border-[#102B52] bg-[#102B52] px-3 py-1.5 text-white">
            Decision: {application.admission_decision || "not_decided"}
          </span>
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
              className={`sps-btn inline-flex shrink-0 min-h-11 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#102B52] text-white"
                  : "bg-[#FAF8F4] text-[#475569] border border-[#DBD5C9] hover:text-[#102B52]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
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
            documents.map((doc) => (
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
                      <strong className="uppercase">{doc.copy_review_status || "uploaded"}</strong>{" "}
                      • Size: {doc.file_size_bytes ? `${(doc.file_size_bytes / 1024).toFixed(0)} KB` : "-"}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === doc.id}
                    onClick={() => void handleDownloadSignedDoc(doc.id)}
                    className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#DBD5C9] bg-white px-3.5 text-xs font-semibold text-[#102B52] hover:bg-[#EFECE4]"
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
                    placeholder="Copy review notes (e.g. legible / blurred scan)..."
                    className="min-h-11 rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52]"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId === doc.id}
                      onClick={() => void handleCopyReview(doc.id, "accepted")}
                      className="sps-btn min-h-11 rounded-xl bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-600"
                    >
                      Accept Copy
                    </button>
                    <button
                      type="button"
                      disabled={busyId === doc.id}
                      onClick={() => void handleCopyReview(doc.id, "replacement_requested")}
                      className="sps-btn min-h-11 rounded-xl border border-amber-400 bg-amber-50 px-3.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                    >
                      Request Replacement
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* Tab 4: Original Physical Verification (Independent of Copy Review) */}
      {activeTab === "verification" && (
        <section className="space-y-4">
          {documents.length === 0 ? (
            <div className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 text-sm text-[#64748B]">
              No documents attached for physical verification.
            </div>
          ) : (
            documents.map((doc) => (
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
                      <strong className="uppercase">
                        {doc.original_verification_status || "pending"}
                      </strong>{" "}
                      • Presented: {doc.original_presented ? "Yes" : "No"}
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
                    disabled={busyId === doc.id}
                    onClick={() => void handleOriginalVerification(doc.id, "verified")}
                    className="sps-btn min-h-11 inline-flex items-center gap-1.5 rounded-xl bg-[#102B52] px-4 text-xs font-semibold text-white hover:bg-[#1D4F91]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#D9A441]" />
                    Mark Original Physically Verified
                  </button>
                  <button
                    type="button"
                    disabled={busyId === doc.id}
                    onClick={() =>
                      void handleOriginalVerification(doc.id, "discrepancy_found")
                    }
                    className="sps-btn min-h-11 rounded-xl border border-red-300 bg-red-50 px-4 text-xs font-semibold text-red-900 hover:bg-red-100"
                  >
                    Record Discrepancy
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* Tab 5: Payment / Form Purchase */}
      {activeTab === "payment" && (
        <section className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 space-y-3">
          <h2 className="text-lg font-bold text-[#102B52]">
            Admission Form Purchase Record
          </h2>
          {paymentOrder ? (
            <dl className="grid gap-3 sm:grid-cols-2 text-sm">
              <div><dt className="text-xs text-[#64748B]">Payment Reference</dt><dd className="font-mono font-bold text-[#102B52]">{paymentOrder.payment_reference}</dd></div>
              <div><dt className="text-xs text-[#64748B]">Amount</dt><dd className="font-bold text-[#102B52]">₹{(paymentOrder.amount_paise / 100).toFixed(2)} INR</dd></div>
              <div><dt className="text-xs text-[#64748B]">Status / Verification</dt><dd className="font-semibold text-[#102B52]">{paymentOrder.payment_status} ({paymentOrder.verification_type})</dd></div>
              <div><dt className="text-xs text-[#64748B]">Environment</dt><dd className="uppercase text-[#102B52]">{paymentOrder.payment_environment}</dd></div>
              <div className="sm:col-span-2 pt-2">
                <Link
                  href={`/admin/payments/transactions/${paymentOrder.id}`}
                  className="sps-btn inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#102B52] px-4 text-xs font-semibold text-white"
                >
                  <ClipboardList className="h-4 w-4 text-[#D9A441]" />
                  Open Full Payment Transaction &amp; Refund Audit
                </Link>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-[#64748B]">
              No linked form-purchase payment order (submitted while form fee was ₹0).
            </p>
          )}
        </section>
      )}

      {/* Tab 6: School Review & Independent Admission Decision */}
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
  );
}
