"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  KeyRound,
  Mail,
  Loader2,
} from "lucide-react";
import { CbseAdmissionForm } from "@/components/CbseAdmissionForm";
import { Button } from "@/components/ui/button";
import { DEFAULT_DOCUMENT_REQUIREMENTS } from "@/lib/admissions/document-security";
import type {
  AdmissionDocumentRequirement,
  AllowedClass,
  DisclosureInfo,
  SchoolSettings,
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

  // Recovery is retained only for parents who purchased the earlier online form.
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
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

      if (data?.unlocked && data.paymentReference && data.applyingClass) {
        setUnlockedReceipt({
          paymentReference: data.paymentReference,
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
      setOtpError("Unable to check an existing form session. You can still complete a new online application.");
    } finally {
      setCheckingSession(false);
    }
  };

  useEffect(() => {
    void loadSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRequestOtp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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
          purpose: "CHECK_EXISTING_PURCHASE",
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
        setOtpMessage(
          data?.message ||
            "If an earlier verified form purchase exists for this email, a 6-digit verification code will be sent."
        );
      }
    } catch {
      setOtpError("Network error while requesting the verification code.");
    } finally {
      setOtpBusy(false);
    }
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
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            Your existing verified admission-form access has been restored.
          </div>
          <p className="mt-1 text-xs">
            Your earlier form access and saved documents remain available. Continue below.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#D9A441] bg-[#FAF8F4] p-4 sm:p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#1D4F91]">
            Sigma Public School • Khordha, Odisha
          </p>
          <h2 className="mt-1 font-heading text-lg font-bold text-[#102B52]">
            Online admission application
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#2B384A]">
            Online payments have been removed. You can complete and submit the admission application without making an online payment. Please bring the applicable document copies and corresponding originals to the School Office for physical verification.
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

      {!unlockedReceipt && (
        <section className="rounded-2xl border border-[#B3AA96] bg-white p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#102B52]">
            <KeyRound className="h-5 w-5 text-[#1D4F91]" />
            <h3 className="font-heading text-base font-bold">
              Already purchased the earlier online form?
            </h3>
          </div>
          <p className="text-sm text-[#475569]">
            Existing verified purchases have not been deleted. Verify the email used for that purchase to restore its saved form and document access.
          </p>
          <form onSubmit={handleRequestOtp} className="flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              required
              value={otpEmail}
              onChange={(event) => setOtpEmail(event.target.value)}
              placeholder="Email used for the earlier purchase"
              aria-label="Email used for the earlier admission form purchase"
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#9E947E] bg-[#FAF8F4] px-3 py-2 text-base sm:text-sm text-[#102B52]"
            />
            <Button
              type="submit"
              variant="outline"
              disabled={otpBusy || !otpEmail.trim()}
              className="min-h-11"
            >
              <Mail className="h-4 w-4" />
              {otpBusy ? "Sending…" : "Send Verification Code"}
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
                onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Enter 6-digit email code"
                aria-label="6-digit email verification code"
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#9E947E] bg-white px-3 py-2 text-base sm:text-sm font-mono text-[#102B52]"
              />
              <Button
                type="submit"
                disabled={otpBusy || otpCode.length !== 6}
                className="min-h-11"
              >
                Verify &amp; Restore Form
              </Button>
            </form>
          )}

          {otpMessage && <p className="text-xs text-[#102B52]">{otpMessage}</p>}
          {otpError && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-800">
              {otpError}
            </p>
          )}

          {existingPurchase?.state === "pending" && (
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
              An earlier payment is still awaiting verification. No new online payment can be made. Please contact the School Office and quote reference {existingPurchase.paymentReference}.
            </p>
          )}
          {existingPurchase?.state === "submitted" && (
            <p className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-950">
              Your earlier application is already submitted. Application reference: {existingPurchase.applicationReference || "Recorded"}.
            </p>
          )}
          {existingPurchase?.state === "none" && (
            <p className="text-xs text-[#64748B]">
              No earlier verified purchase was found for this email and academic session.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
