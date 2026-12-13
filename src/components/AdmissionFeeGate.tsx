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
  Mail,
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
  parentEmail?: string;
  academicSession: string;
  applyingClass: AllowedClass;
  amountPaise: number;
  paidAt: string | null;
  verifiedAt: string | null;
}

interface ExistingPurchaseOtpResult {
  state: "active" | "submitted" | "pending" | "none";
  paymentReference?: string;
  academicSession?: string;
  applyingClass?: AllowedClass;
  amountPaise?: number;
  applicationReference?: string;
  studentName?: string;
}

interface AdmissionFeeGateProps {
  settings: SchoolSettings;
  disclosure: DisclosureInfo;
  telHref: string;
  whatsappUrl: string;
  documentRequirements?: AdmissionDocumentRequirement[];
  gatewayReady?: boolean;
}

export function AdmissionFeeGate({
  settings,
  disclosure,
  telHref,
  whatsappUrl,
  documentRequirements = DEFAULT_DOCUMENT_REQUIREMENTS,
  gatewayReady = true,
}: AdmissionFeeGateProps) {
  const feePaise = settings.admission_fee_paise ?? 10000;
  const feeInr = (feePaise / 100).toFixed(0);
  const activeSession = settings.active_academic_session?.trim() || "2027-28";

  const [selectedClass, setSelectedClass] = useState<AllowedClass | "">("");
  const [parentEmail, setParentEmail] = useState("");
  const [payerMobile, setPayerMobile] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  // Email OTP lookup & cross-device resume
  const [otpEmail, setOtpEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpMessage, setOtpMessage] = useState("");
  const [otpError, setOtpError] = useState("");
  const [existingPurchase, setExistingPurchase] =
    useState<ExistingPurchaseOtpResult | null>(null);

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
        parentEmail?: string;
        academicSession?: string;
        applyingClass?: AllowedClass;
        amountPaise?: number;
        paidAt?: string | null;
        verifiedAt?: string | null;
        draftPayload?: Record<string, unknown>;
        documents?: UploadedDocumentItem[];
      } | null;

      if (json?.unlocked && json.paymentReference && json.applyingClass) {
        setUnlockedReceipt({
          paymentReference: json.paymentReference,
          parentEmail: json.parentEmail || "",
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
      // Non-fatal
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

  if (feePaise <= 0 || !gatewayReady || unlockedReceipt) {
    return (
      <div className="space-y-5">
        {feePaise > 0 && !gatewayReady && !unlockedReceipt && (
          <div className="no-print flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-xs sm:text-sm text-amber-950">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              <strong>Online UPI Payment Pending Setup:</strong> Complete and submit your Admission Application Form below. The ₹{feeInr} Admission Form Fee may be paid at the School Office during original document verification.
            </span>
          </div>
        )}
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
    const cleanEmail = parentEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address you can access.");
      return;
    }
    if (payerMobile.trim() && !/^[6-9]\d{9}$/.test(payerMobile.trim())) {
      setError("If provided, mobile number must be a valid 10-digit Indian number.");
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
          parent_email: cleanEmail,
          payer_mobile: payerMobile.trim() || undefined,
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

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError("");
    setOtpMessage("");
    setOtpBusy(true);
    try {
      const res = await fetch("/api/admissions/session/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: otpEmail.trim(),
          academic_session: activeSession,
          purpose: "CHECK_EXISTING_PURCHASE",
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        message?: string;
        error?: string;
      } | null;
      if (!res.ok) {
        setOtpError(json?.error || "Unable to send verification code.");
      } else {
        setOtpSent(true);
        setOtpMessage(
          json?.message ||
            "If a verified Admission Form purchase exists for this email address, a 6-digit code has been sent."
        );
      }
    } catch {
      setOtpError("Network error sending verification code.");
    } finally {
      setOtpBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError("");
    setOtpBusy(true);
    try {
      const res = await fetch("/api/admissions/session/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: otpEmail.trim(),
          otp: otpCode.trim(),
          academic_session: activeSession,
        }),
      });
      const json = (await res.json().catch(() => null)) as
        | (ExistingPurchaseOtpResult & { error?: string })
        | null;

      if (!res.ok || !json) {
        setOtpError(json?.error || "Invalid verification code.");
      } else {
        setExistingPurchase(json);
      }
    } catch {
      setOtpError("Network error verifying code.");
    } finally {
      setOtpBusy(false);
    }
  };

  // If OTP verified an existing active or submitted purchase, NEVER show another checkout
  if (existingPurchase?.state === "active") {
    return (
      <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2.5 text-emerald-950">
          <CheckCircle2 className="h-6 w-6 text-emerald-700" />
          <h2 className="font-heading text-xl font-bold">
            You have already purchased the admission form!
          </h2>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-emerald-200 bg-white p-4 text-sm text-[#102B52]">
          <div><dt className="text-xs text-[#4A586E]">Payment Status</dt><dd className="font-bold text-emerald-800">Successful</dd></div>
          <div><dt className="text-xs text-[#4A586E]">Admission Form Fee</dt><dd className="font-bold">₹{((existingPurchase.amountPaise ?? feePaise) / 100).toFixed(0)}</dd></div>
          <div><dt className="text-xs text-[#4A586E]">Academic Session</dt><dd className="font-bold">{existingPurchase.academicSession}</dd></div>
          <div><dt className="text-xs text-[#4A586E]">Payment Reference</dt><dd className="font-mono font-bold">{existingPurchase.paymentReference}</dd></div>
        </dl>
        <Button
          type="button"
          size="lg"
          onClick={() => void loadSession()}
          className="min-h-12"
        >
          <span>Continue My Admission Form</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  if (existingPurchase?.state === "submitted") {
    return (
      <div className="rounded-2xl border-2 border-[#102B52] bg-[#FAF8F4] p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2.5 text-[#102B52]">
          <CheckCircle2 className="h-6 w-6 text-emerald-700" />
          <h2 className="font-heading text-xl font-bold">
            Your admission application has already been submitted.
          </h2>
        </div>
        <p className="text-sm text-[#2B384A]">
          Your admission form has already been submitted successfully. No additional payment or submission is required.
        </p>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#DBD5C9] bg-white p-4 text-sm text-[#102B52]">
          <div><dt className="text-xs text-[#4A586E]">Application Reference</dt><dd className="font-mono font-bold">{existingPurchase.applicationReference || "Recorded"}</dd></div>
          <div><dt className="text-xs text-[#4A586E]">Payment Reference</dt><dd className="font-mono font-bold">{existingPurchase.paymentReference}</dd></div>
          <div><dt className="text-xs text-[#4A586E]">Class / Session</dt><dd className="font-bold">{existingPurchase.applyingClass} ({existingPurchase.academicSession})</dd></div>
        </dl>
        <Link
          href={`/admissions/payment/${encodeURIComponent(existingPurchase.paymentReference || "")}`}
          className="sps-btn inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-sm font-bold text-white"
        >
          <span>View Form Purchase Receipt</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border-2 border-[#102B52] bg-[#FAF8F4] p-5 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DBD5C9] pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#1D4F91]">
              SIGMA PUBLIC SCHOOL • Khordha, Odisha
            </p>
            <h2 className="mt-1 font-heading text-xl sm:text-2xl font-bold text-[#102B52]">
              Purchase Sigma Public School Admission Form
            </h2>
            <p className="mt-1 text-sm text-[#2B384A]">
              Academic Session: <strong>{activeSession}</strong> • Classes Pre-Nursery to Class X • Payment Provider: <strong>UPI Gateway</strong>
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
            <div className="sm:col-span-2">
              <label
                htmlFor="fee_parent_email"
                className="block text-xs font-bold text-[#102B52]"
              >
                Email address <span className="text-red-600">*</span>
              </label>
              <input
                id="fee_parent_email"
                type="email"
                required
                value={parentEmail}
                onChange={(e) => {
                  setParentEmail(e.target.value);
                  setError("");
                }}
                placeholder="Enter your email address"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3.5 py-2 text-base sm:text-sm font-medium text-[#102B52]"
              />
              <p className="mt-1 text-[11px] text-[#4A586E]">
                Your payment confirmation, admission form access link and important application updates will be sent to this email address. Please enter an email address you can access.
              </p>
            </div>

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
                Parent Mobile Number (Optional)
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
                placeholder="10-digit mobile (optional)"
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
              <span>One verified purchase unlocks your form permanently until submitted</span>
            </span>
          </div>
        </form>

        {/* Check Previous Purchase / Resume with Email OTP */}
        <div className="border-t border-[#DBD5C9] pt-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#102B52]">
            <KeyRound className="h-4 w-4 text-[#1D4F91]" />
            <span>
              Already purchased the admission form? Verify your email to continue without paying again:
            </span>
          </div>

          <form onSubmit={handleRequestOtp} className="flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              required
              value={otpEmail}
              onChange={(e) => setOtpEmail(e.target.value)}
              placeholder="Enter email used during form purchase"
              aria-label="Registered purchase email"
              className="min-h-11 flex-1 rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
            />
            <Button
              type="submit"
              variant="outline"
              disabled={otpBusy || !otpEmail.trim()}
              className="min-h-11"
            >
              <Mail className="h-4 w-4" />
              <span>{otpBusy ? "Sending…" : "Send Verification Code"}</span>
            </Button>
          </form>

          {otpSent && (
            <form onSubmit={handleVerifyOtp} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Enter 6-digit email OTP"
                aria-label="6-digit verification code"
                className="min-h-11 flex-1 rounded-xl border border-[#9E947E] bg-white px-3 py-2 text-base sm:text-sm font-mono"
              />
              <Button
                type="submit"
                disabled={otpBusy || otpCode.length !== 6}
                className="min-h-11"
              >
                Verify &amp; Continue
              </Button>
            </form>
          )}

          {otpMessage && (
            <p className="text-xs font-medium text-[#102B52]">{otpMessage}</p>
          )}
          {otpError && (
            <p className="text-xs font-semibold text-red-700">{otpError}</p>
          )}
          {existingPurchase?.state === "pending" && (
            <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-950">
              We are still verifying your payment. Please wait for confirmation before attempting another payment.{" "}
              <Link
                href={`/admissions/payment/${encodeURIComponent(existingPurchase.paymentReference || "")}`}
                className="underline"
              >
                Check Status
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
