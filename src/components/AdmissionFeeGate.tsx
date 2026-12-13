"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
} from "lucide-react";
import { CbseAdmissionForm } from "@/components/CbseAdmissionForm";
import { Button } from "@/components/ui/button";
import { DEFAULT_DOCUMENT_REQUIREMENTS } from "@/lib/admissions/document-security";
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
  const activeSession = settings.active_academic_session?.trim() || "2027-28";
  const [checkingSession, setCheckingSession] = useState(true);
  const [unlockedReceipt, setUnlockedReceipt] =
    useState<UnlockedPurchaseReceipt | null>(null);
  const [initialDraft, setInitialDraft] = useState<Record<string, unknown>>({});
  const [initialDocs, setInitialDocs] = useState<UploadedDocumentItem[]>([]);

  // Independent parent session & legacy verified form recovery via Email OTP
  const [selectedClass, setSelectedClass] = useState<AllowedClass | "">("");
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpMessage, setOtpMessage] = useState("");
  const [otpError, setOtpError] = useState("");
  const [existingPurchase, setExistingPurchase] =
    useState<ExistingPurchaseOtpResult | null>(null);

  const loadSession = async () => {
    setCheckingSession(true);
    try {
      const response = await fetch("/api/admissions/session", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const data = (await response.json().catch(() => null)) as {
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

      if (data?.unlocked && data.applyingClass) {
        setUnlockedReceipt({
          paymentReference: data.paymentReference ?? "",
          parentEmail: data.parentEmail || "",
          academicSession: data.academicSession || activeSession,
          applyingClass: data.applyingClass,
          amountPaise: data.amountPaise ?? 0,
          paidAt: data.paidAt ?? null,
          verifiedAt: data.verifiedAt ?? null,
        });
        setInitialDraft(data.draftPayload ?? {});
        setInitialDocs(data.documents ?? []);
      }
    } catch {
      setOtpError("Unable to check an existing form session. You can verify your email below to begin.");
    } finally {
      setCheckingSession(false);
    }
  };

  useEffect(() => {
    void loadSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!otpSent || (secondsLeft <= 0 && resendCooldown <= 0)) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpSent, secondsLeft, resendCooldown]);

  const requestOtpCode = async () => {
    if (otpBusy || !otpEmail.trim()) return;
    setOtpError("");
    setOtpMessage("");
    setOtpBusy(true);

    try {
      const response = await fetch("/api/admissions/session/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: otpEmail.trim(),
          academic_session: activeSession,
          purpose: "START_APPLICATION",
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        message?: string;
        error?: string;
      } | null;

      if (!response.ok) {
        setOtpError(data?.error || "Unable to send the verification code.");
      } else {
        setOtpSent(true);
        setOtpCode("");
        setSecondsLeft(120);
        setResendCooldown(30);
        setOtpMessage(
          data?.message ||
            "A 6-digit verification code has been sent to your email address."
        );
      }
    } catch {
      setOtpError("Network error while requesting the verification code.");
    } finally {
      setOtpBusy(false);
    }
  };

  const handleRequestOtp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await requestOtpCode();
  };

  const handleVerifyOtp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setOtpError("");
    setOtpBusy(true);

    try {
      const response = await fetch("/api/admissions/session/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: otpEmail.trim(),
          otp: otpCode.trim(),
          academic_session: activeSession,
          ...(selectedClass ? { applying_class: selectedClass } : {}),
          purpose: "START_APPLICATION",
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | (ExistingPurchaseOtpResult & { error?: string })
        | null;

      if (!response.ok || !data) {
        setOtpError(data?.error || "The verification code is invalid or expired.");
        return;
      }

      setExistingPurchase(data);
      if (data.state === "active") {
        await loadSession();
      }
    } catch {
      setOtpError("Network error while verifying the code.");
    } finally {
      setOtpBusy(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] p-8 text-center">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#102B52]" />
        <p className="mt-3 text-sm font-semibold text-[#102B52]">
          Preparing your admission application…
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {unlockedReceipt ? (
        <>
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              {unlockedReceipt.paymentReference
                ? "Your existing verified admission-form access has been restored."
                : "Email verified — your Online Admission Application is ready."}
            </div>
            <p className="mt-1 text-xs">
              Complete the online admission application form and submit the required document copies. The School Office will contact you regarding the next steps. Please bring the corresponding original documents to the school for physical verification.
            </p>
          </div>

          <CbseAdmissionForm
            settings={settings}
            disclosure={disclosure}
            telHref={telHref}
            whatsappUrl={whatsappUrl}
            lockedClass={unlockedReceipt.applyingClass}
            purchaseReceipt={unlockedReceipt}
            initialDraft={initialDraft}
            initialDocs={initialDocs}
            documentRequirements={documentRequirements}
          />
        </>
      ) : (
        <section className="rounded-2xl border-2 border-[#102B52] bg-[#FAF8F4] p-5 sm:p-7 space-y-5 shadow-xs">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#1D4F91]">
              Sigma Public School • Khordha, Odisha • Session {activeSession}
            </p>
            <h2 className="mt-1 font-heading text-xl font-bold text-[#102B52]">
              Start or Resume Admission Application
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#2B384A]">
              Complete the online admission application form and submit the required document copies. The School Office will contact you regarding the next steps. Please bring the corresponding original documents to the school for physical verification.
            </p>
          </div>

          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="admission_start_class"
                  className="block text-xs font-bold text-[#102B52] mb-1.5"
                >
                  Class Applying For <span className="text-red-600">*</span>
                </label>
                <select
                  id="admission_start_class"
                  required
                  value={selectedClass}
                  onChange={(event) => setSelectedClass(event.target.value as AllowedClass | "")}
                  className="min-h-11 w-full rounded-xl border border-[#9E947E] bg-white px-3 py-2 text-base sm:text-sm text-[#102B52]"
                >
                  <option value="">Select Class (Pre-Nursery – Class X)</option>
                  {ALLOWED_CLASSES.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="admission_start_email"
                  className="block text-xs font-bold text-[#102B52] mb-1.5"
                >
                  Parent / Guardian Email Address <span className="text-red-600">*</span>
                </label>
                <input
                  id="admission_start_email"
                  type="email"
                  required
                  value={otpEmail}
                  onChange={(event) => setOtpEmail(event.target.value)}
                  placeholder="Enter parent email address"
                  className="min-h-11 w-full rounded-xl border border-[#9E947E] bg-white px-3 py-2 text-base sm:text-sm text-[#102B52]"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={otpBusy || !otpEmail.trim()}
              aria-busy={otpBusy}
              className={`group min-h-11 w-full sm:w-auto border border-[#D9A441]/70 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] ${
                otpError && !otpSent ? "animate-button-shake" : ""
              }`}
            >
              {otpBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#D9A441]" />
                  <span>Sending Code…</span>
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4 text-[#D9A441] transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6" />
                  <span>Send 6-Digit Verification Code</span>
                </>
              )}
            </Button>
          </form>

          {otpSent && (
            <div className="space-y-3 border-t border-[#DBD5C9] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div
                  className={`inline-flex items-center gap-1.5 font-semibold ${
                    secondsLeft > 0 ? "text-[#102B52]" : "text-red-700"
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {secondsLeft > 0 ? (
                    <span>
                      Code expires in{" "}
                      <span className="font-mono font-bold">
                        {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
                        {String(secondsLeft % 60).padStart(2, "0")}
                      </span>
                    </span>
                  ) : (
                    <span>Code expired. Please resend a new verification code.</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void requestOtpCode()}
                  disabled={otpBusy || resendCooldown > 0}
                  className="group sps-btn inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#102B52] bg-white px-3 py-1.5 text-xs font-bold text-[#102B52] transition-all duration-200 hover:bg-[#102B52] hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 transition-transform duration-300 ${
                      otpBusy ? "animate-spin" : "group-hover:rotate-180"
                    }`}
                  />
                  <span>
                    {resendCooldown > 0
                      ? `Resend in ${resendCooldown}s`
                      : "Resend Code"}
                  </span>
                </button>
              </div>

              <form onSubmit={handleVerifyOtp} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="Enter 6-digit email code"
                  aria-label="6-digit email verification code"
                  className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#9E947E] bg-white px-3 py-2 text-base sm:text-sm font-mono text-[#102B52]"
                />
                <Button
                  type="submit"
                  disabled={otpBusy || otpCode.length !== 6 || secondsLeft <= 0}
                  aria-busy={otpBusy}
                  className={`group min-h-11 border border-[#D9A441]/70 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] ${
                    otpError && otpSent ? "animate-button-shake" : ""
                  }`}
                >
                  {otpBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-[#D9A441]" />
                      <span>Verifying…</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-4 w-4 text-[#D9A441] transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110" />
                      <span>Verify &amp; Open Admission Form</span>
                    </>
                  )}
                </Button>
              </form>
            </div>
          )}

          {otpMessage && <p className="text-xs font-medium text-[#102B52]">{otpMessage}</p>}
          {otpError && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-800">
              {otpError}
            </p>
          )}
          {existingPurchase?.state === "submitted" && (
            <p className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-950">
              Your application is already submitted. Application reference: {existingPurchase.applicationReference || "Recorded"}.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
