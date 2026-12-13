"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Lock,
  QrCode,
  RefreshCw,
} from "lucide-react";
import { MANDATORY_FORM_PURCHASE_DISCLAIMER } from "@/lib/admissions/document-security";

export type ScreenPaymentStatus =
  | "pending"
  | "under_review"
  | "verified"
  | "failed"
  | "expired";

export interface AdmissionPaymentScreenProps {
  amountPaise: number;
  currency?: string;
  academicSession: string;
  paymentReference: string;
  upiId: string;
  payeeName: string;
  upiUri: string;
  sandboxMode?: boolean;
  paymentStatus: ScreenPaymentStatus;
  onRefreshStatus: () => Promise<void>;
  onSubmitUtr?: (utr: string) => Promise<{ ok: boolean; error?: string }>;
}

const STATUS_LABELS: Record<ScreenPaymentStatus, string> = {
  pending: "Awaiting payment",
  under_review: "Payment under verification",
  verified: "Payment verified",
  failed: "Payment failed",
  expired: "Payment session expired",
};

export default function AdmissionPaymentScreen({
  amountPaise,
  currency = "INR",
  academicSession,
  paymentReference,
  upiId,
  payeeName,
  upiUri,
  sandboxMode = true,
  paymentStatus,
  onRefreshStatus,
  onSubmitUtr,
}: AdmissionPaymentScreenProps) {
  const [copied, setCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [utrInput, setUtrInput] = useState("");
  const [utrBusy, setUtrBusy] = useState(false);
  const [utrError, setUtrError] = useState("");

  const formattedAmount = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amountPaise / 100);

  async function copyUpiId() {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  async function refreshStatus() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefreshStatus();
    } finally {
      setRefreshing(false);
    }
  }

  async function handleUtrFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!onSubmitUtr || utrBusy) return;
    setUtrError("");
    const cleaned = utrInput.trim().toUpperCase();
    if (!/^[A-Z0-9]{8,24}$/.test(cleaned)) {
      setUtrError("Enter a valid 8–24 character UPI UTR / Transaction Reference.");
      return;
    }
    setUtrBusy(true);
    try {
      const res = await onSubmitUtr(cleaned);
      if (!res.ok) {
        setUtrError(res.error || "Unable to submit UTR reference.");
      }
    } finally {
      setUtrBusy(false);
    }
  }

  return (
    <div className="w-full text-[#102B52]">
      <section className="overflow-hidden rounded-3xl border border-[#D9D2C5] bg-white shadow-[0_18px_55px_rgba(16,43,82,0.13)]">
        {/* Navy & Gold Header */}
        <header className="relative overflow-hidden bg-[#102B52] px-5 py-6 text-center text-white sm:px-10 sm:py-7">
          <div
            aria-hidden="true"
            className="absolute -bottom-16 -right-10 h-32 w-72 rotate-[-12deg] rounded-full bg-[#D9A441]"
          />
          <div className="relative z-10">
            <div className="mx-auto mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[#F6D58E]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="font-heading text-xl font-bold tracking-tight sm:text-3xl">
              Secure Payment – Admission Form
            </h1>
            <p className="mt-1.5 text-xs text-blue-100 sm:text-base">
              Pay the Admission Form Fee of {formattedAmount} to continue your application
            </p>
          </div>
        </header>

        <div className="p-4 sm:p-8">
          {sandboxMode ? (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm font-semibold text-amber-950">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span>Sandbox test mode — do not make a real payment.</span>
            </div>
          ) : (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs sm:text-sm font-semibold text-emerald-950">
              <Lock className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>Official School Payment — Payee configured for Sigma Public School, Khordha. Payment status is confirmed only after server verification.</span>
            </div>
          )}

          <div className="grid gap-8 md:grid-cols-2">
            {/* Left: Payment Details */}
            <section className="space-y-4">
              <div className="flex items-center gap-3 border-b border-[#E8E3DA] pb-5">
                <Image
                  src="/school-assets/logo.jpg"
                  alt="Sigma Public School Crest"
                  width={56}
                  height={56}
                  className="h-14 w-14 rounded-xl border border-[#D9A441] bg-[#FAF8F4] object-contain p-1"
                />
                <div>
                  <h2 className="font-heading text-lg sm:text-xl font-bold text-[#102B52]">
                    Sigma Public School
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Khordha, Odisha
                  </p>
                </div>
              </div>

              <div className="flex items-end justify-between gap-3 py-2">
                <div>
                  <h3 className="font-heading text-lg sm:text-xl font-bold text-[#102B52]">
                    Admission Form Fee
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    For Online Admission Form – Not a Confirmation of Admission
                  </p>
                </div>
                <p className="whitespace-nowrap text-3xl font-extrabold text-[#102B52]">
                  {formattedAmount}
                </p>
              </div>

              <div className="space-y-3.5 rounded-2xl bg-[#F8F6F0] p-4 sm:p-5 text-xs sm:text-sm">
                <Detail label="Academic Session" value={academicSession} />
                <Detail label="Form Type" value="Admission Form Purchase" />
                <Detail label="Payment Reference" value={paymentReference} mono />
                <Detail label="Payment Mode" value="UPI (Server Verified)" />
                <Detail
                  label="Payment Status"
                  value={STATUS_LABELS[paymentStatus]}
                />
              </div>
            </section>

            {/* Right: Dynamic Order-Bound QR Code */}
            <section className="flex flex-col items-center border-t border-[#E8E3DA] pt-7 text-center md:border-l md:border-t-0 md:pl-8 md:pt-0">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FAF8F4] text-[#102B52]">
                <QrCode className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-2 font-heading text-lg sm:text-xl font-bold text-[#102B52]">
                Scan &amp; Pay with UPI
              </h2>
              <p className="mt-1.5 max-w-sm text-xs sm:text-sm leading-6 text-slate-600">
                Open any UPI app (PhonePe, Google Pay, Paytm, BHIM), scan this QR code and pay {formattedAmount}.
              </p>

              <div className="mt-5 rounded-2xl border-2 border-[#D9A441] bg-white p-3.5 shadow-xs">
                <QRCodeSVG
                  value={upiUri}
                  size={220}
                  level="H"
                  includeMargin
                  title={`Admission form UPI payment QR code for ${paymentReference}`}
                />
              </div>

              <p className="mt-3 text-xs text-slate-600">
                Amount: <strong>{formattedAmount}</strong> · Payee:{" "}
                <strong>{payeeName}</strong>
              </p>

              <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs font-semibold text-slate-600">
                {["BHIM UPI", "Google Pay", "PhonePe", "Paytm"].map((app) => (
                  <span
                    key={app}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5"
                  >
                    {app}
                  </span>
                ))}
              </div>
            </section>
          </div>

          {/* Alternative UPI ID & App Deep-Link */}
          <section className="mt-8 rounded-2xl border border-[#E8E3DA] bg-[#FAFAF8] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#102B52]">
                  Pay using UPI ID
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  Copy the verified UPI ID or open your UPI app directly.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <button
                  type="button"
                  onClick={copyUpiId}
                  className="sps-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#102B52] bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#102B52] hover:bg-[#102B52] hover:text-white cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span className="font-mono">{upiId}</span>
                    </>
                  )}
                </button>

                <a
                  href={upiUri}
                  className="sps-btn sps-btn-primary inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#173D70]"
                >
                  <span>Open UPI App to Pay</span>
                  <ExternalLink className="h-4 w-4 text-[#D9A441]" aria-hidden="true" />
                </a>
              </div>
            </div>

            {onSubmitUtr && paymentStatus === "pending" && (
              <form
                onSubmit={handleUtrFormSubmit}
                className="border-t border-[#E8E3DA] pt-4 space-y-2.5"
              >
                <label
                  htmlFor="screen_utr_input"
                  className="block text-xs font-bold text-[#102B52]"
                >
                  Already paid via QR or UPI App? Enter your 12-digit UTR / Transaction Reference:
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="screen_utr_input"
                    type="text"
                    required
                    minLength={8}
                    maxLength={24}
                    value={utrInput}
                    onChange={(e) => {
                      setUtrInput(e.target.value.toUpperCase());
                      setUtrError("");
                    }}
                    placeholder="e.g. 434812345678"
                    className="min-h-11 flex-1 rounded-xl border border-[#B3AA96] bg-white px-3.5 py-2 text-base sm:text-sm font-mono text-[#102B52]"
                  />
                  <button
                    type="submit"
                    disabled={utrBusy}
                    className="sps-btn min-h-11 rounded-xl bg-[#D9A441] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#102B52] hover:bg-[#E5B354] disabled:opacity-50 cursor-pointer"
                  >
                    {utrBusy ? "Submitting…" : "Submit UTR for Verification"}
                  </button>
                </div>
                {utrError && (
                  <p role="alert" className="text-xs font-semibold text-red-700">
                    {utrError}
                  </p>
                )}
                <p className="text-[11px] text-slate-600">
                  Submitting a UTR records your claim for School Office bank verification; it does not unlock the form until verified.
                </p>
              </form>
            )}
          </section>

          {/* Important Disclaimer */}
          <aside className="mt-5 rounded-xl border border-[#E9DFC9] bg-[#F8F3E9] p-4 text-xs sm:text-sm leading-6 text-slate-700">
            <strong className="text-[#102B52]">Important: </strong>
            {MANDATORY_FORM_PURCHASE_DISCLAIMER}
          </aside>

          {/* Footer */}
          <footer className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={refreshStatus}
              disabled={refreshing}
              aria-busy={refreshing}
              className="sps-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-[#102B52] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#102B52] transition hover:bg-[#102B52] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>{refreshing ? "Checking..." : "Refresh Payment Status"}</span>
            </button>

            <Link
              href="/contact"
              className="text-center text-xs sm:text-sm font-semibold text-[#20558A] underline underline-offset-4"
            >
              Need help? Contact School Office
            </Link>
          </footer>
        </div>
      </section>
    </div>
  );
}

function Detail({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
      <span className="font-semibold text-slate-600">{label}</span>
      <span
        className={`break-all font-bold text-[#102B52] sm:text-right ${
          mono ? "font-mono" : ""
        }`}
      >
        {value}
      </span>
    </div>
  );
}
