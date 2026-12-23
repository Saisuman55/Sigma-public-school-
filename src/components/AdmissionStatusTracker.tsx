"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileWarning,
  Loader2,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface StatusResult {
  application: {
    referenceNo: string;
    academicSession: string;
    applyingClass: string;
    studentName: string;
    status: string;
    formStatus: string;
    physicalVerificationStatus: string;
    principalReviewRequired: boolean;
    principalReviewStatus: string;
    admissionDecision: string;
    allottedClass: string;
    allottedAdmissionNo: string;
    clarificationMessage: string;
    ageEligibilityStatus: string;
    ageEligibilityReviewRequested: boolean;
    submittedAt: string;
  };
  documents: Array<{
    label: string;
    copyReviewStatus: string;
    originalVerificationStatus: string;
    parentNote: string;
  }>;
}

const HUMAN_STATUS: Record<string, string> = {
  SUBMITTED: "Application Submitted",
  UNDER_REVIEW: "Under School Review",
  DOCS_VERIFIED: "Documents Verified",
  ADMITTED: "Admission Approved",
  WAITLISTED: "Waitlisted",
  WITHDRAWN: "Withdrawn",
  not_started: "Not Started",
  pending: "Pending Office Verification",
  partially_verified: "Partially Verified",
  verified: "Originals Verified",
  discrepancy_found: "Discrepancy Noted",
  not_decided: "Decision Pending",
  approved: "Approved",
  not_approved: "Not Approved",
  waitlisted: "Waitlisted",
  NOT_REQUIRED: "Not Required",
  PENDING_REVIEW: "Awaiting Principal Review",
  APPROVED: "Principal Approved",
  DECLINED: "Principal Declined",
  upload_pending: "Upload Pending",
  uploaded: "Uploaded",
  under_review: "Under Review",
  accepted: "Accepted",
  replacement_requested: "Replacement Requested",
};

function labelFor(code: string): string {
  return HUMAN_STATUS[code] ?? code.replaceAll("_", " ");
}

function formatDate(iso: string): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function computeStageIndex(app: StatusResult["application"]): number {
  if (app.admissionDecision === "approved" || app.status === "ADMITTED") return 4;
  if (
    app.admissionDecision === "waitlisted" ||
    app.admissionDecision === "not_approved" ||
    app.status === "WAITLISTED"
  ) {
    return 4;
  }
  if (app.physicalVerificationStatus === "verified" || app.status === "DOCS_VERIFIED") {
    return 3;
  }
  if (app.status === "UNDER_REVIEW" || app.formStatus === "under_school_review") {
    return 2;
  }
  return 1;
}

export function AdmissionStatusTracker({
  telHref,
  whatsappUrl,
}: {
  telHref: string;
  whatsappUrl: string;
}) {
  const [referenceNo, setReferenceNo] = useState("");
  const [email, setEmail] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<StatusResult | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admissions/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referenceNo: referenceNo.trim(),
          email: email.trim(),
          dateOfBirth: dateOfBirth.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Unable to fetch application status.");
        return;
      }
      setResult(data as StatusResult);
    } catch {
      setError("Network error. Please try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  const stageIndex = result ? computeStageIndex(result.application) : 0;
  const stages = [
    { id: 1, title: "Submitted", desc: "Application received" },
    { id: 2, title: "Office Review", desc: "Copies & eligibility check" },
    { id: 3, title: "Verification", desc: "Original documents at office" },
    { id: 4, title: "Decision", desc: "Final admission outcome" },
  ];

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-8">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#102B52] text-[#D9A441]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-bold text-[#102B52]">
              Verify Your Application Details
            </h2>
            <p className="mt-1 text-sm text-[#2B384A]">
              Enter all three details below to securely view your child&apos;s
              admission application progress. No personal documents are exposed
              on this page.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-3">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#102B52]">
              Reference Number <span className="text-red-600">*</span>
            </span>
            <input
              type="text"
              required
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="e.g. SPS-ADM-2027-0001"
              className="w-full rounded-xl border border-[#B3AA96] bg-white px-3.5 py-2.5 text-sm text-[#102B52] focus:border-[#1D4F91] focus:outline-none focus:ring-2 focus:ring-[#1D4F91]/20"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#102B52]">
              Parent Email <span className="text-red-600">*</span>
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="parent@example.com"
              className="w-full rounded-xl border border-[#B3AA96] bg-white px-3.5 py-2.5 text-sm text-[#102B52] focus:border-[#1D4F91] focus:outline-none focus:ring-2 focus:ring-[#1D4F91]/20"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#102B52]">
              Student Date of Birth <span className="text-red-600">*</span>
            </span>
            <input
              type="date"
              required
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="w-full rounded-xl border border-[#B3AA96] bg-white px-3.5 py-2.5 text-sm text-[#102B52] focus:border-[#1D4F91] focus:outline-none focus:ring-2 focus:ring-[#1D4F91]/20"
            />
          </label>

          <div className="sm:col-span-3 flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="sps-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#102B52] px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#1D4F91] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Search className="h-4 w-4 text-[#D9A441]" aria-hidden="true" />
              )}
              <span>{loading ? "Checking Status..." : "Check Application Status"}</span>
            </button>
            <Link
              href="/admissions/apply"
              className="text-xs font-semibold text-[#1D4F91] underline underline-offset-4 hover:text-[#102B52]"
            >
              Need to start or continue an application?
            </Link>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </Card>

      {result && (
        <div className="space-y-6">
          <Card className="p-5 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DDD7CA] pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#1D4F91]">
                  {result.application.referenceNo} • Session{" "}
                  {result.application.academicSession}
                </p>
                <h3 className="mt-1 font-heading text-2xl font-bold text-[#102B52]">
                  {result.application.studentName}
                </h3>
                <p className="mt-1 text-sm text-[#2B384A]">
                  Applying for{" "}
                  <strong className="text-[#102B52]">
                    {result.application.applyingClass}
                  </strong>{" "}
                  • Submitted {formatDate(result.application.submittedAt)}
                </p>
              </div>
              <Badge variant="navy" className="text-xs">
                {labelFor(result.application.status)}
              </Badge>
            </div>

            {/* Progress timeline */}
            <ol className="mt-6 grid gap-3 sm:grid-cols-4">
              {stages.map((stage) => {
                const done = stageIndex >= stage.id;
                const current = stageIndex === stage.id;
                return (
                  <li
                    key={stage.id}
                    className={`rounded-xl border p-3.5 ${
                      done
                        ? "border-[#102B52] bg-[#102B52]/5"
                        : "border-[#DDD7CA] bg-[#FAF8F4]"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {done ? (
                        <CheckCircle2
                          className={`h-4 w-4 ${
                            current ? "text-[#1D4F91]" : "text-emerald-700"
                          }`}
                          aria-hidden="true"
                        />
                      ) : (
                        <Clock
                          className="h-4 w-4 text-slate-400"
                          aria-hidden="true"
                        />
                      )}
                      <span className="text-xs font-bold text-[#102B52]">
                        {stage.title}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#2B384A]">{stage.desc}</p>
                  </li>
                );
              })}
            </ol>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-[#DDD7CA] bg-[#FAF8F4] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4F91]">
                  Physical Verification
                </p>
                <p className="mt-1 text-sm font-bold text-[#102B52]">
                  {labelFor(result.application.physicalVerificationStatus)}
                </p>
              </div>
              <div className="rounded-xl border border-[#DDD7CA] bg-[#FAF8F4] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4F91]">
                  Principal Review
                </p>
                <p className="mt-1 text-sm font-bold text-[#102B52]">
                  {result.application.principalReviewRequired
                    ? labelFor(result.application.principalReviewStatus)
                    : "Not Required"}
                </p>
              </div>
              <div className="rounded-xl border border-[#DDD7CA] bg-[#FAF8F4] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4F91]">
                  Admission Decision
                </p>
                <p className="mt-1 text-sm font-bold text-[#102B52]">
                  {labelFor(result.application.admissionDecision)}
                </p>
                {result.application.allottedClass && (
                  <p className="mt-0.5 text-xs text-[#2B384A]">
                    Allotted: {result.application.allottedClass}
                    {result.application.allottedAdmissionNo
                      ? ` • No. ${result.application.allottedAdmissionNo}`
                      : ""}
                  </p>
                )}
              </div>
            </div>

            {result.application.clarificationMessage && (
              <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                <div className="flex items-center gap-2 font-bold">
                  <FileWarning className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Message from the School Office</span>
                </div>
                <p className="mt-1 leading-relaxed">
                  {result.application.clarificationMessage}
                </p>
              </div>
            )}
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2 text-[#102B52]">
              <FileCheck2 className="h-5 w-5 text-[#1D4F91]" aria-hidden="true" />
              <h3 className="font-heading text-lg font-bold">
                Document Review Status
              </h3>
            </div>
            {result.documents.length === 0 ? (
              <p className="mt-3 text-sm text-[#2B384A]">
                No digital document copies are attached to this application yet.
                Please bring originals during your School Office verification
                visit.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[#DDD7CA]">
                {result.documents.map((doc, idx) => (
                  <li key={`${doc.label}-${idx}`} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#102B52]">
                        {doc.label}
                      </span>
                      <Badge
                        variant={
                          doc.copyReviewStatus === "replacement_requested"
                            ? "gold"
                            : "navy"
                        }
                      >
                        {labelFor(doc.copyReviewStatus)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#2B384A]">
                      Original at Office:{" "}
                      {labelFor(doc.originalVerificationStatus)}
                    </p>
                    {doc.parentNote && (
                      <p className="mt-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
                        Action requested: {doc.parentNote}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#DDD7CA] pt-4 text-xs text-[#2B384A]">
              <span>Questions about your status?</span>
              {telHref && (
                <a
                  href={telHref}
                  className="font-semibold text-[#1D4F91] underline underline-offset-4"
                >
                  Call School Office
                </a>
              )}
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#1D4F91] underline underline-offset-4"
                >
                  WhatsApp Helpdesk
                </a>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
