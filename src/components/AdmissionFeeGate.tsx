"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Info,
  KeyRound,
  Loader2,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { CbseAdmissionForm } from "@/components/CbseAdmissionForm";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_DOCUMENT_REQUIREMENTS,
  MANDATORY_FORM_PURCHASE_DISCLAIMER,
} from "@/lib/admissions/document-security";
import {
  ALLOWED_CLASSES,
  type AdmissionDocumentRequirement,
  type AllowedClass,
  type DisclosureInfo,
  type SchoolSettings,
} from "@/lib/types";

export interface UploadedDocumentItem {
  id: string;
  requirement_key: string;
  document_type: string;
  original_file_name: string;
  mime_type: string;
  file_size_bytes: number;
  copy_review_status: string;
  created_at: string;
  previewUrl?: string | null;
}

export interface UnlockedPurchaseReceipt {
  paymentReference: string;
  academicSession: string;
  applyingClass: AllowedClass;
  amountPaise: number;
  paidAt: string | null;
  verifiedAt: string | null;
}

interface AdmissionFeeGateProps {
  settings: SchoolSettings;
  disclosure: DisclosureInfo;
  telHref: string;
  whatsappUrl: string;
  documentRequirements?: AdmissionDocumentRequirement[];
}

export function AdmissionFeeGate({
  settings,
  disclosure,
  telHref,
  whatsappUrl,
  documentRequirements = DEFAULT_DOCUMENT_REQUIREMENTS,
}: AdmissionFeeGateProps) {
  const feePaise = settings.admission_fee_paise ?? 10000;
  const feeInr = (feePaise / 100).toFixed(0);
  const activeSession = settings.active_academic_session?.trim() || "2027-28";

  const [selectedClass, setSelectedClass] = useState<AllowedClass | "">("");
  const [payerMobile, setPayerMobile] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  // Resume state (cross-device via Payment Reference + Registered Parent Mobile)
  const [resumeRef, setResumeRef] = useState("");
  const [resumeMobile, setResumeMobile] = useState("");
  const [resuming, setResuming] = useState(false);
  const [resumeError, setResumeError] = useState("");

  // Active unlocked session (backed by HttpOnly cookie)
  const [checkingSession, setCheckingSession] = useState(feePaise > 0);
  const [unlockedReceipt, setUnlockedReceipt] =
    useState<UnlockedPurchaseReceipt | null>(null);
  const [initialDraft, setInitialDraft] = useState<Record<string, unknown>>({});
  const [initialDocs, setInitialDocs] = useState<UploadedDocumentItem[]>([]);
  const idempotencyKeyRef = useRef<string>("");

  const loadSession = async () => {
    if (feePaise <= 0) {
      setCheckingSession(false);
      return;
    }
    setCheckingSession(true);
    try {
      const res = await fetch("/api/admissions/session", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const json = (await res.json().catch(() => null)) as {
        unlocked?: boolean;
        paymentReference?: string;
        academicSession?: string;
        applyingClass?: AllowedClass;
        amountPaise?: number;
        paidAt?: string | null;
        verifiedAt?: string | null;
        draftPayload?: Record<string, unknown>;
        documents?: UploadedDocumentItem[];
        applicationSubmitted?: boolean;
      } | null;

      if (json?.unlocked && json.paymentReference && json.applyingClass) {
        setUnlockedReceipt({
          paymentReference: json.paymentReference,
          academicSession: json.academicSession || activeSession,
          applyingClass: json.applyingClass,
          amountPaise: json.amountPaise ?? feePaise,
          paidAt: json.paidAt ?? null,
          verifiedAt: json.verifiedAt ?? null,
        });
        setInitialDraft(json.draftPayload ?? {});
        setInitialDocs(json.documents ?? []);
      }
    } catch {
      // Non-fatal; parent sees purchase/resume card
    } finally {
      setCheckingSession(false);
    }
  };

  useEffect(() => {
    void loadSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feePaise]);

  if (checkingSession) {
    return (
      <div className="rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] p-8 text-center">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#102B52]" />
        <p className="mt-3 text-sm font-semibold text-[#102B52]">
          Checking your Admission Form session…
        </p>
      </div>
    );
  }

  if (feePaise <= 0 || unlockedReceipt) {
    return (
      <div className="space-y-5">
        {unlockedReceipt && (
          <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-950">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
                <h2 className="font-heading text-sm sm:text-base font-bold">
                  SIGMA PUBLIC SCHOOL – ADMISSION FORM PURCHASE RECEIPT
                </h2>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="no-print min-h-9"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Receipt</span>
              </Button>
            </div>

            <dl className="grid grid-cols-2 sm:grid-cols-5 gap-2 rounded-xl border border-emerald-200 bg-white p-3 text-xs text-[#102B52]">
              <div>
                <dt className="text-[#4A586E]">Item</dt>
                <dd className="font-bold">Admission Form Fee</dd>
              </div>
              <div>
                <dt className="text-[#4A586E]">Amount</dt>
                <dd className="font-bold">
                  ₹{(unlockedReceipt.amountPaise / 100).toFixed(0)}
                </dd>
              </div>
              <div>
                <dt className="text-[#4A586E]">Payment reference</dt>
                <dd className="font-mono font-bold">
                  {unlockedReceipt.paymentReference}
                </dd>
              </div>
              <div>
                <dt className="text-[#4A586E]">Academic session</dt>
                <dd className="font-bold">{unlockedReceipt.academicSession}</dd>
              </div>
              <div>
                <dt className="text-[#4A586E]">Payment status</dt>
                <dd className="font-bold text-emerald-800">Verified</dd>
              </div>
            </dl>

            <p className="text-xs text-emerald-950">
              {MANDATORY_FORM_PURCHASE_DISCLAIMER}
            </p>
          </div>
        )}

        <CbseAdmissionForm
          settings={settings}
          disclosure={disclosure}
          telHref={telHref}
          whatsappUrl={whatsappUrl}
          lockedClass={unlockedReceipt?.applyingClass}
          purchaseReceipt={unlockedReceipt}
          initialDraft={initialDraft}
          initialDocs={initialDocs}
          documentRequirements={documentRequirements}
        />
      </div>
    );
  }

  const handlePurchaseForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!selectedClass) {
      setError("Please select the class your child is applying for.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(payerMobile.trim())) {
      setError(
        "Enter a valid 10-digit parent mobile number (required to resume your form on any device)."
      );
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `pay-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/admissions/payments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applying_class: selectedClass,
          academic_session: activeSession,
          payer_mobile: payerMobile.trim(),
          idempotency_key: idempotencyKeyRef.current,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        paymentReference?: string;
        paymentUrl?: string;
        error?: string;
      } | null;

      if (!res.ok || !data?.paymentUrl) {
        setError(data?.error || "Unable to initiate form purchase right now.");
        return;
      }

      window.location.href = data.paymentUrl;
    } catch {
      setError("Network error while connecting to payment service.");
    } finally {
      setCreating(false);
    }
  };

  const handleCrossDeviceResume = async (e: React.FormEvent) => {
    e.preventDefault();
    setResumeError("");
    setResuming(true);
    try {
      const res = await fetch("/api/admissions/session/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          payment_reference: resumeRef.trim().toUpperCase(),
          payer_mobile: resumeMobile.trim(),
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;
      if (!res.ok || !json?.ok) {
        setResumeError(json?.error || "Unable to resume your form purchase.");
        return;
      }
      await loadSession();
    } catch {
      setResumeError("Network error while resuming form session.");
    } finally {
      setResuming(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border-2 border-[#102B52] bg-[#FAF8F4] p-5 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DBD5C9] pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#1D4F91]">
              SIGMA PUBLIC SCHOOL • Khordha, Odisha
            </p>
            <h2 className="mt-1 font-heading text-xl sm:text-2xl font-bold text-[#102B52]">
              Online Admission Form – {activeSession}
            </h2>
            <p className="mt-1 text-sm text-[#2B384A]">
              Classes Pre-Nursery to Class X • Payment Provider: <strong>UPI Gateway</strong>
            </p>
          </div>
          <div className="rounded-xl border-2 border-[#D9A441] bg-[#EFECE4] px-4 py-2.5 text-right">
            <div className="text-[11px] font-bold uppercase text-[#4A586E]">
              Admission Form Fee
            </div>
            <div className="font-heading text-2xl font-bold text-[#102B52]">
              ₹{feeInr}
            </div>
          </div>
        </div>

        {/* Mandatory Parent-Facing Disclaimer & Policy */}
        <div className="rounded-xl border border-[#D9A441]/70 bg-[#EFECE4] p-4 text-xs sm:text-sm text-[#1E2A3A] space-y-2">
          <div className="flex items-center gap-2 font-bold text-[#102B52]">
            <Info className="h-4 w-4 text-[#1D4F91]" />
            <span>Important Information Before Purchasing the Admission Form</span>
          </div>
          <p className="text-xs leading-relaxed text-[#102B52] font-medium">
            {MANDATORY_FORM_PURCHASE_DISCLAIMER}
          </p>
          <p className="text-xs text-[#2B384A] border-t border-[#DBD5C9] pt-2">
            <strong>Policy Notice:</strong>{" "}
            {settings.form_fee_policy_notice ||
              "Refund, cancellation, and applicable exemption policies for the ₹100 Admission Form Fee are governed by Sigma Public School's approved policy (available at the School Office)."}
          </p>
        </div>

        <form onSubmit={handlePurchaseForm} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="fee_applying_class"
                className="block text-xs font-bold text-[#102B52]"
              >
                Class Applying For <span className="text-red-600">*</span>
              </label>
              <select
                id="fee_applying_class"
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value as AllowedClass | "");
                  setError("");
                }}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3.5 py-2 text-base sm:text-sm font-medium text-[#102B52]"
              >
                <option value="">Choose Class (Pre-Nursery – Class X)</option>
                {ALLOWED_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="fee_payer_mobile"
                className="block text-xs font-bold text-[#102B52]"
              >
                Parent Mobile Number (10-digit) <span className="text-red-600">*</span>
              </label>
              <input
                id="fee_payer_mobile"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={payerMobile}
                onChange={(e) => {
                  setPayerMobile(e.target.value.replace(/\D/g, "").slice(0, 10));
                  setError("");
                }}
                placeholder="10-digit mobile for draft & resume"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3.5 py-2 text-base sm:text-sm font-medium text-[#102B52]"
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <Button
              type="submit"
              size="lg"
              disabled={creating}
              aria-busy={creating}
              className="min-h-[48px] w-full sm:w-auto"
            >
              {creating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#D9A441]" />
                  <span>Creating Form Purchase Order…</span>
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4 text-[#D9A441]" />
                  <span>Purchase Admission Form – ₹{feeInr}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>

            <span className="inline-flex items-center gap-1.5 text-xs text-[#4A586E]">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              <span>Server-verified form purchase unlocks full form &amp; document upload</span>
            </span>
          </div>
        </form>

        {/* Cross-Device Resume & Status Lookup */}
        <div className="border-t border-[#DBD5C9] pt-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#102B52]">
            <KeyRound className="h-4 w-4 text-[#1D4F91]" />
            <span>
              Already purchased the Admission Form? Resume your form on any browser or device:
            </span>
          </div>
          <form
            onSubmit={handleCrossDeviceResume}
            className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
          >
            <input
              type="text"
              value={resumeRef}
              onChange={(e) => setResumeRef(e.target.value.trim().toUpperCase())}
              placeholder="Payment Ref (SPS-ADM-PAY-...)"
              aria-label="Form purchase payment reference"
              className="min-h-11 rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm font-mono"
            />
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={resumeMobile}
              onChange={(e) =>
                setResumeMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              placeholder="Registered 10-digit Mobile"
              aria-label="Registered parent mobile number"
              className="min-h-11 rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
            />
            <Button
              type="submit"
              variant="outline"
              disabled={resuming || !resumeRef || resumeMobile.length !== 10}
              className="min-h-11"
            >
              {resuming ? "Verifying…" : "Resume Form"}
            </Button>
          </form>

          {resumeError && (
            <p className="text-xs font-semibold text-red-700">{resumeError}</p>
          )}

          {resumeRef && (
            <p className="text-xs text-[#4A586E]">
              Need to check payment confirmation first?{" "}
              <Link
                href={`/admissions/payment/${encodeURIComponent(resumeRef)}`}
                className="font-semibold text-[#1D4F91] underline"
              >
                View Payment Status &amp; Receipt
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
