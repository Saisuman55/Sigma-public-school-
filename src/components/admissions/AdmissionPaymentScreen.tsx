"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertTriangle,
  ArrowRight,
  AtSign,
  Check,
  Copy,
  ExternalLink,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { MANDATORY_FORM_PURCHASE_DISCLAIMER } from "@/lib/admissions/document-security";

export type ScreenPaymentStatus =
  | "pending"
  | "under_review"
  | "verified"
  | "failed"
  | "expired";

export type CheckoutMethod = "upi_qr" | "upi_apps" | "upi_id";

export interface AdmissionPaymentScreenProps {
  amountPaise: number;
  currency?: string;
  academicSession: string;
  applyingClass?: string;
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

const UPI_APPS = [
  { id: "gpay", name: "Google Pay", badge: "GPay", accent: "border-blue-200 bg-blue-50/70 text-[#102B52]" },
  { id: "phonepe", name: "PhonePe", badge: "PhonePe", accent: "border-purple-200 bg-purple-50/70 text-[#102B52]" },
  { id: "paytm", name: "Paytm", badge: "Paytm", accent: "border-sky-200 bg-sky-50/70 text-[#102B52]" },
  { id: "bhim", name: "BHIM UPI", badge: "BHIM", accent: "border-amber-200 bg-amber-50/70 text-[#102B52]" },
] as const;

export default function AdmissionPaymentScreen({
  amountPaise,
  currency = "INR",
  academicSession,
  applyingClass,
  paymentReference,
  upiId,
  payeeName,
  upiUri,
  sandboxMode = true,
  paymentStatus,
  onRefreshStatus,
  onSubmitUtr,
}: AdmissionPaymentScreenProps) {
  const [selectedMethod, setSelectedMethod] = useState<CheckoutMethod>("upi_qr");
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
      {/* Compact Mobile Order Summary Bar */}
      <div className="mb-3 flex items-center justify-between rounded-2xl border border-[#DBD5C9] bg-white px-4 py-3 shadow-xs md:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-[#102B52]">
            {payeeName} • Admission Form
          </p>
          <p className="truncate font-mono text-[11px] text-[#4A586E]">
            {paymentReference}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg font-extrabold text-[#102B52]">{formattedAmount}</p>
          <span className="inline-block rounded-full bg-[#EFECE4] px-2 py-0.5 text-[10px] font-bold text-[#102B52]">
            {STATUS_LABELS[paymentStatus]}
          </span>
        </div>
      </div>

      <section className="overflow-hidden rounded-3xl border border-[#D9D2C5] bg-white shadow-[0_18px_55px_rgba(16,43,82,0.13)]">
        {/* Top Checkout Header */}
        <header className="relative overflow-hidden bg-[#102B52] px-5 py-5 text-white sm:px-8 sm:py-6">
          <div
            aria-hidden="true"
            className="absolute -bottom-16 -right-10 h-32 w-72 rotate-[-12deg] rounded-full bg-[#D9A441]/90"
          />
          <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 border border-[#D9A441]/50">
                <Lock className="h-5 w-5 text-[#D9A441]" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#D9A441]">
                  Secure Checkout
                </p>
                <h1 className="font-heading text-lg sm:text-2xl font-bold tracking-tight">
                  Admission Form Purchase — {formattedAmount}
                </h1>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-blue-50">
              <ShieldCheck className="h-3.5 w-3.5 text-[#D9A441]" aria-hidden="true" />
              <span>{sandboxMode ? "Sandbox Mode" : "Official School Payment"}</span>
            </div>
          </div>
        </header>

        <div className="p-4 sm:p-8">
          {sandboxMode ? (
            <div className="mb-6 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm font-semibold text-amber-950">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span>Sandbox test mode — do not make a real payment.</span>
            </div>
          ) : (
            <div className="mb-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs sm:text-sm font-semibold text-emerald-950">
              <Lock className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>
                Payee configured for {payeeName}, Khordha. Form access unlocks only after authoritative payment verification.
              </span>
            </div>
          )}

          {/* Two-Column Razorpay-Inspired Checkout Body */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* LEFT — ORDER SUMMARY */}
            <aside className="lg:col-span-5 space-y-5 rounded-2xl border border-[#E8E3DA] bg-[#FAF8F4] p-5">
              <div className="flex items-center gap-3 border-b border-[#E8E3DA] pb-4">
                <Image
                  src="/school-assets/logo.jpg"
                  alt="Sigma Public School Crest"
                  width={52}
                  height={52}
                  className="h-13 w-13 rounded-xl border border-[#D9A441] bg-white object-contain p-1"
                />
                <div>
                  <h2 className="font-heading text-base sm:text-lg font-bold text-[#102B52]">
                    {payeeName}
                  </h2>
                  <p className="text-xs text-slate-600">
                    Verified Payee • Khordha, Odisha
                  </p>
                </div>
              </div>

              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-[#4A586E]">
                    Payable Amount
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Admission Form Purchase Only
                  </p>
                </div>
                <p className="whitespace-nowrap text-3xl font-extrabold text-[#102B52]">
                  {formattedAmount}
                </p>
              </div>

              <dl className="space-y-3 rounded-xl border border-[#E8E3DA] bg-white p-4 text-xs sm:text-sm">
                <Detail label="Purpose" value="Admission Form Purchase" />
                <Detail label="Academic Session" value={academicSession} />
                {applyingClass && (
                  <Detail label="Class Applying For" value={applyingClass} />
                )}
                <Detail label="Payment Reference" value={paymentReference} mono />
                <Detail
                  label="Order Status"
                  value={STATUS_LABELS[paymentStatus]}
                />
              </dl>

              <div className="rounded-xl border border-[#E9DFC9] bg-[#F8F3E9] p-3.5 text-xs leading-5 text-slate-700">
                <strong className="text-[#102B52]">What you are paying for: </strong>
                ₹100 unlocks one Sigma Public School Online Admission Form for {academicSession}. Switching payment methods below keeps this same order reference.
              </div>
            </aside>

            {/* RIGHT — SELECTABLE PAYMENT METHODS */}
            <section
              aria-label="Payment methods"
              className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-[#E8E3DA] bg-white p-4 sm:p-6 space-y-5"
            >
              <div>
                <h2 className="font-heading text-base sm:text-lg font-bold text-[#102B52]">
                  Choose Payment Method
                </h2>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
                  All UPI options use your same order reference ({paymentReference}).
                </p>

                {/* Method Tabs */}
                <div
                  role="tablist"
                  aria-label="UPI payment options"
                  className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#EFECE4] p-1.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={selectedMethod === "upi_qr"}
                    onClick={() => setSelectedMethod("upi_qr")}
                    className={`sps-btn flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                      selectedMethod === "upi_qr"
                        ? "bg-[#102B52] text-white shadow-xs"
                        : "text-[#102B52] hover:bg-white/70"
                    }`}
                  >
                    <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>UPI QR</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={selectedMethod === "upi_apps"}
                    onClick={() => setSelectedMethod("upi_apps")}
                    className={`sps-btn flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                      selectedMethod === "upi_apps"
                        ? "bg-[#102B52] text-white shadow-xs"
                        : "text-[#102B52] hover:bg-white/70"
                    }`}
                  >
                    <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>UPI Apps</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={selectedMethod === "upi_id"}
                    onClick={() => setSelectedMethod("upi_id")}
                    className={`sps-btn flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                      selectedMethod === "upi_id"
                        ? "bg-[#102B52] text-white shadow-xs"
                        : "text-[#102B52] hover:bg-white/70"
                    }`}
                  >
                    <AtSign className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>UPI ID</span>
                  </button>
                </div>

                {/* Panel 1: UPI QR Code */}
                {selectedMethod === "upi_qr" && (
                  <div
                    role="tabpanel"
                    className="mt-5 flex flex-col items-center rounded-2xl border border-[#E8E3DA] bg-[#FAF8F4] p-5 text-center"
                  >
                    <p className="text-xs sm:text-sm font-semibold text-[#102B52]">
                      Scan with Google Pay, PhonePe, Paytm, or BHIM and pay {formattedAmount}
                    </p>
                    <div className="mt-4 rounded-2xl border-2 border-[#D9A441] bg-white p-3.5 shadow-xs">
                      <QRCodeSVG
                        value={upiUri}
                        size={210}
                        level="H"
                        includeMargin
                        title={`Admission form UPI payment QR code for ${paymentReference}`}
                      />
                    </div>
                    <p className="mt-3 text-xs text-slate-600">
                      Amount: <strong>{formattedAmount}</strong> · Payee:{" "}
                      <strong>{payeeName}</strong>
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#4A586E]">
                      Order Ref: {paymentReference}
                    </p>
                  </div>
                )}

                {/* Panel 2: UPI Applications */}
                {selectedMethod === "upi_apps" && (
                  <div
                    role="tabpanel"
                    className="mt-5 rounded-2xl border border-[#E8E3DA] bg-[#FAF8F4] p-5 space-y-4"
                  >
                    <div>
                      <h3 className="text-sm font-bold text-[#102B52]">
                        Pay using your installed UPI App
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Best on mobile phones. Tapping any app opens the same {formattedAmount} order intent for {payeeName}.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {UPI_APPS.map((app) => (
                        <a
                          key={app.id}
                          href={upiUri}
                          className={`sps-btn flex min-h-12 items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-bold transition hover:border-[#102B52] hover:shadow-xs ${app.accent}`}
                        >
                          <span>{app.name}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#102B52]" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                    <a
                      href={upiUri}
                      className="sps-btn sps-btn-primary inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#173D70]"
                    >
                      <span>Open Default UPI App ({formattedAmount})</span>
                      <ArrowRight className="h-4 w-4 text-[#D9A441]" aria-hidden="true" />
                    </a>
                  </div>
                )}

                {/* Panel 3: UPI ID */}
                {selectedMethod === "upi_id" && (
                  <div
                    role="tabpanel"
                    className="mt-5 rounded-2xl border border-[#E8E3DA] bg-[#FAF8F4] p-5 space-y-4"
                  >
                    <div>
                      <h3 className="text-sm font-bold text-[#102B52]">
                        Pay directly to School UPI ID
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Copy the UPI ID below, send {formattedAmount} from your UPI app, and enter the 12-digit UTR reference below.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <div className="flex min-h-11 flex-1 items-center rounded-xl border border-[#D5CDBE] bg-white px-3.5 py-2 font-mono text-sm font-bold text-[#102B52] break-all">
                        {upiId}
                      </div>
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
                            <span>Copy UPI ID</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* UTR Submission Form (Same Order) */}
              {onSubmitUtr && paymentStatus === "pending" && (
                <form
                  onSubmit={handleUtrFormSubmit}
                  className="rounded-2xl border border-[#E8E3DA] bg-[#FAFAF8] p-4 space-y-2.5"
                >
                  <label
                    htmlFor="screen_utr_input"
                    className="block text-xs font-bold text-[#102B52]"
                  >
                    Completed payment? Enter your 12-digit UPI UTR / Transaction Reference:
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
                    Submitting a UTR records your claim for School Office verification; it does not unlock the form until the transaction is verified.
                  </p>
                </form>
              )}
            </section>
          </div>

          {/* Mandatory Disclaimer */}
          <aside className="mt-6 rounded-xl border border-[#E9DFC9] bg-[#F8F3E9] p-4 text-xs sm:text-sm leading-6 text-slate-700">
            <strong className="text-[#102B52]">Important: </strong>
            {MANDATORY_FORM_PURCHASE_DISCLAIMER}
          </aside>

          {/* Footer */}
          <footer className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
    <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-3">
      <dt className="font-semibold text-slate-600">{label}</dt>
      <dd
        className={`break-all font-bold text-[#102B52] sm:text-right ${
          mono ? "font-mono" : ""
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
