"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Info,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { CbseAdmissionForm } from "@/components/CbseAdmissionForm";
import { Button } from "@/components/ui/button";
import {
  ALLOWED_CLASSES,
  type AllowedClass,
  type DisclosureInfo,
  type SchoolSettings,
} from "@/lib/types";

interface AdmissionFeeGateProps {
  settings: SchoolSettings;
  disclosure: DisclosureInfo;
  telHref: string;
  whatsappUrl: string;
}

export function AdmissionFeeGate({
  settings,
  disclosure,
  telHref,
  whatsappUrl,
}: AdmissionFeeGateProps) {
  const feePaise = settings.admission_fee_paise ?? 10000;
  const feeInr = (feePaise / 100).toFixed(2);
  const activeSession = settings.active_academic_session?.trim() || "2027-28";

  const [selectedClass, setSelectedClass] = useState<AllowedClass | "">("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [lookupRef, setLookupRef] = useState("");
  const [verifiedToken, setVerifiedToken] = useState<string>("");
  const [lockedClass, setLockedClass] = useState<AllowedClass | undefined>(
    undefined
  );
  const [checkingToken, setCheckingToken] = useState(false);
  const idempotencyKeyRef = useRef<string>("");

  useEffect(() => {
    if (typeof window === "undefined" || feePaise <= 0) return;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref")?.trim() || "";
    const token = params.get("token")?.trim() || "";
    if (!ref || !token) return;

    setCheckingToken(true);
    fetch(`/api/admissions/payments/${encodeURIComponent(ref)}`)
      .then((r) => r.json())
      .then(
        (data: {
          status?: string;
          applyingClass?: AllowedClass;
          applicationSubmitted?: boolean;
          error?: string;
        }) => {
          if (data.status === "paid" && !data.applicationSubmitted && data.applyingClass) {
            setVerifiedToken(token);
            setLockedClass(data.applyingClass);
          } else if (data.applicationSubmitted) {
            setError("An application has already been submitted for this payment reference.");
          } else if (data.error) {
            setError(data.error);
          }
        }
      )
      .catch(() => {
        setError("Unable to verify payment session right now.");
      })
      .finally(() => setCheckingToken(false));
  }, [feePaise]);

  if (feePaise <= 0 || verifiedToken) {
    return (
      <div className="space-y-4">
        {verifiedToken && (
          <div className="no-print flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-950">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              Application Fee Verified ({lockedClass}) — Complete your admission
              application below.
            </span>
          </div>
        )}
        <CbseAdmissionForm
          settings={settings}
          disclosure={disclosure}
          telHref={telHref}
          whatsappUrl={whatsappUrl}
          paymentAccessToken={verifiedToken}
          lockedClass={lockedClass}
        />
      </div>
    );
  }

  if (checkingToken) {
    return (
      <div className="rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] p-8 text-center">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#102B52]" />
        <p className="mt-3 text-sm font-semibold text-[#102B52]">
          Verifying payment confirmation…
        </p>
      </div>
    );
  }

  const handlePayFee = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!selectedClass) {
      setError("Please select the class your child is applying for.");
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
          idempotency_key: idempotencyKeyRef.current,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        paymentReference?: string;
        paymentUrl?: string;
        error?: string;
      } | null;

      if (!res.ok || !data?.paymentUrl) {
        setError(data?.error || "Unable to initiate fee payment right now.");
        return;
      }

      window.location.href = data.paymentUrl;
    } catch {
      setError("Network error while connecting to payment service.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border-2 border-[#102B52] bg-[#FAF8F4] p-5 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DBD5C9] pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#1D4F91]">
              Sigma Public School • Khordha, Odisha
            </p>
            <h2 className="mt-1 font-heading text-xl sm:text-2xl font-bold text-[#102B52]">
              Online Admission Application Processing Fee
            </h2>
            <p className="mt-1 text-sm text-[#2B384A]">
              Academic Session: <strong>{activeSession}</strong> • Classes Pre-Nursery to Class X
            </p>
          </div>
          <div className="rounded-xl border-2 border-[#D9A441] bg-[#EFECE4] px-4 py-2.5 text-right">
            <div className="text-[11px] font-bold uppercase text-[#4A586E]">
              Application Processing Fee
            </div>
            <div className="font-heading text-2xl font-bold text-[#102B52]">
              ₹{feeInr}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#D9A441]/60 bg-[#EFECE4] p-4 text-xs sm:text-sm text-[#1E2A3A] space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-[#102B52]">
            <Info className="h-4 w-4 text-[#1D4F91]" />
            <span>Important Fee &amp; Admission Terms</span>
          </div>
          <ul className="list-disc pl-5 space-y-1 text-xs text-[#2B384A]">
            <li>This ₹{feeInr} charge is strictly an <strong>application processing fee</strong>, not tuition fees.</li>
            <li>
              <strong>Payment of the application processing fee does not guarantee admission.</strong>{" "}
              All applications are subject to the school&apos;s eligibility requirements and approval.
            </li>
            <li>Please verify the payable amount (₹{feeInr} INR) before proceeding to UPI checkout.</li>
            <li>Server-verified payment confirmation is required before accessing the application form.</li>
          </ul>
        </div>

        <form onSubmit={handlePayFee} className="space-y-4">
          <div>
            <label
              htmlFor="fee_applying_class"
              className="block text-xs font-bold text-[#102B52]"
            >
              Select Class Applying For <span className="text-red-600">*</span>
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
                  <span>Creating Payment Order…</span>
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4 text-[#D9A441]" />
                  <span>Pay ₹{feeInr} Application Fee</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>

            <span className="inline-flex items-center gap-1.5 text-xs text-[#4A586E]">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              <span>Secure server-verified UPI checkout</span>
            </span>
          </div>
        </form>

        {/* Resume / Check Existing Payment Reference */}
        <div className="border-t border-[#DBD5C9] pt-4">
          <p className="text-xs font-bold text-[#102B52]">
            Already paid? Check payment status or resume your application:
          </p>
          <div className="mt-2 flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={lookupRef}
              onChange={(e) => setLookupRef(e.target.value.trim().toUpperCase())}
              placeholder="Enter Payment Ref (e.g. SPS-ADM-PAY-...)"
              aria-label="Existing payment reference"
              className="min-h-11 flex-1 rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm font-mono"
            />
            <Link
              href={
                lookupRef
                  ? `/admissions/payment/${encodeURIComponent(lookupRef)}`
                  : "#"
              }
              aria-disabled={!lookupRef}
              className={`sps-btn inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2 text-xs font-bold ${
                lookupRef
                  ? "bg-[#102B52] text-white hover:bg-[#1D4F91]"
                  : "pointer-events-none bg-[#D4CCB9] text-[#4A586E]"
              }`}
            >
              Check Payment Status
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
