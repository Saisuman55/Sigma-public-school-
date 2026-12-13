"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  Printer,
  RefreshCw,
  XCircle,
} from "lucide-react";
import AdmissionPaymentScreen from "@/components/admissions/AdmissionPaymentScreen";
import { Button } from "@/components/ui/button";
import { MANDATORY_FORM_PURCHASE_DISCLAIMER } from "@/lib/admissions/document-security";

interface PaymentStatusResponse {
  paymentReference: string;
  academicSession: string;
  applyingClass: string;
  amountPaise: number;
  currency: string;
  environment: string;
  status: string;
  verificationType: string;
  expiresAt: string | null;
  paidAt: string | null;
  verifiedAt: string | null;
  applicationSubmitted: boolean;
  emailDeliveryStatus?: string | null;
  draftStatus?: string | null;
  isDirectUpi?: boolean;
  utrReference?: string | null;
  directUpi?: {
    configured: boolean;
    vpa: string | null;
    payeeName: string;
    upiIntentUrl: string | null;
  } | null;
  hasActiveSession: boolean;
  error?: string;
}

export function PaymentStatusClient({ reference }: { reference: string }) {
  const [data, setData] = useState<PaymentStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [utrInput, setUtrInput] = useState("");
  const [utrSubmitting, setUtrSubmitting] = useState(false);
  const [utrError, setUtrError] = useState("");

  const fetchStatus = useCallback(async () => {
    if (!reference) {
      setError("Missing payment reference.");
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(
        `/api/admissions/payments/${encodeURIComponent(reference)}`,
        { cache: "no-store", credentials: "same-origin" }
      );
      const json = (await res.json().catch(() => null)) as PaymentStatusResponse | null;
      if (!res.ok || !json) {
        setError(json?.error || "Unable to fetch payment status.");
      } else {
        setData(json);
        setError("");
      }
    } catch {
      setError("Network error checking payment status.");
    } finally {
      setLoading(false);
    }
  }, [reference]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    if (!data) return;
    if (
      data.status !== "created" &&
      data.status !== "pending" &&
      data.status !== "under_review" &&
      data.status !== "manual_verification_required"
    ) {
      return;
    }
    const timer = window.setInterval(fetchStatus, 5000);
    return () => window.clearInterval(timer);
  }, [data, fetchStatus]);

  const handleUtrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUtrError("");
    const cleaned = utrInput.trim().toUpperCase();
    if (!/^[A-Z0-9]{8,24}$/.test(cleaned)) {
      setUtrError("Enter a valid 8–24 character UPI UTR / Transaction Reference.");
      return;
    }
    setUtrSubmitting(true);
    try {
      const res = await fetch(
        `/api/admissions/payments/${encodeURIComponent(reference)}/submit-utr`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ utr_reference: cleaned }),
        }
      );
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;
      if (!res.ok || !json?.ok) {
        setUtrError(json?.error || "Unable to submit UTR reference.");
        return;
      }
      await fetchStatus();
    } catch {
      setUtrError("Network error submitting UTR reference.");
    } finally {
      setUtrSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] p-8 text-center">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#102B52]" />
        <p className="mt-3 text-sm font-semibold text-[#102B52]">
          Checking server-verified form purchase status…
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 space-y-4 text-center">
        <XCircle className="mx-auto h-8 w-8 text-red-700" />
        <h2 className="font-heading text-lg font-bold text-red-950">
          Form Purchase Status Unavailable
        </h2>
        <p className="text-sm text-red-800">{error || "Payment record not found."}</p>
        <Link
          href="/admissions/apply"
          className="sps-btn inline-flex min-h-11 items-center justify-center rounded-xl bg-[#102B52] px-5 py-2.5 text-sm font-bold text-white"
        >
          Return to Online Admission Form
        </Link>
      </div>
    );
  }

  const amountInr = (data.amountPaise / 100).toFixed(0);
  const isPaid = data.status === "paid";
  const isReview =
    data.status === "under_review" ||
    data.status === "manual_verification_required";
  const isFailedOrExpired =
    data.status === "failed" || data.status === "expired";

  // When Direct UPI QR payment is pending & configured, render the full dynamic QR payment screen
  if (
    !isPaid &&
    !isReview &&
    !isFailedOrExpired &&
    data.isDirectUpi &&
    data.directUpi?.configured &&
    data.directUpi.vpa &&
    data.directUpi.upiIntentUrl
  ) {
    return (
      <AdmissionPaymentScreen
        amountPaise={data.amountPaise}
        currency={data.currency}
        academicSession={data.academicSession}
        paymentReference={data.paymentReference}
        upiId={data.directUpi.vpa}
        payeeName={data.directUpi.payeeName}
        upiUri={data.directUpi.upiIntentUrl}
        sandboxMode={data.environment === "sandbox"}
        paymentStatus="pending"
        onRefreshStatus={fetchStatus}
        onSubmitUtr={async (cleanedUtr) => {
          try {
            const res = await fetch(
              `/api/admissions/payments/${encodeURIComponent(reference)}/submit-utr`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ utr_reference: cleanedUtr }),
              }
            );
            const json = (await res.json().catch(() => null)) as {
              ok?: boolean;
              error?: string;
            } | null;
            if (!res.ok || !json?.ok) {
              return { ok: false, error: json?.error || "Unable to submit UTR reference." };
            }
            await fetchStatus();
            return { ok: true };
          } catch {
            return { ok: false, error: "Network error submitting UTR reference." };
          }
        }}
      />
    );
  }

  return (
    <div className="rounded-2xl border-2 border-[#102B52] bg-[#FAF8F4] p-6 sm:p-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DBD5C9] pb-4">
        <div>
          <p className="text-xs font-bold uppercase text-[#4A586E]">
            Form Purchase Reference
          </p>
          <p className="font-mono text-base font-bold text-[#102B52]">
            {data.paymentReference}
          </p>
        </div>
        <div className="text-right">
          {data.environment === "sandbox" ? (
            <span className="mb-1 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
              Sandbox Test Mode
            </span>
          ) : (
            <span className="mb-1 inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-900">
              Official School Payment
            </span>
          )}
          <div className="font-heading text-xl font-bold text-[#102B52]">
            ₹{amountInr} INR
          </div>
        </div>
      </div>

      {isPaid && (
        <div className="space-y-4">
          <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50 p-5 space-y-3">
            <div className="flex items-center gap-2.5 text-emerald-900">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-700 animate-success-pop" />
              <h2 className="font-heading text-base sm:text-lg font-bold">
                SIGMA PUBLIC SCHOOL – ADMISSION FORM PURCHASE RECEIPT
              </h2>
            </div>

            <p className="rounded-lg border border-emerald-200 bg-white p-3 text-xs sm:text-sm text-emerald-950 font-medium">
              {data.applicationSubmitted
                ? "Your admission form has already been submitted successfully. No additional payment or submission is required."
                : data.draftStatus === "draft"
                  ? "You have already purchased this admission form. Continue completing your saved application. No additional payment is required."
                  : "Your admission form payment has been successfully verified. Your form is ready whenever you are. We have sent the confirmation and access link to your registered email address."}
            </p>

            {(data.emailDeliveryStatus === "FAILED" ||
              data.emailDeliveryStatus === "DEAD_LETTER") && (
              <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                Your payment is successful, but we could not deliver the confirmation email yet. Your form purchase remains active. Please retry email delivery or contact the School Office.
              </p>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-emerald-200 bg-white p-3.5 text-xs text-[#102B52]">
              <div>
                <dt className="text-[#4A586E]">Item</dt>
                <dd className="font-bold">Admission Form Fee ({data.applyingClass})</dd>
              </div>
              <div>
                <dt className="text-[#4A586E]">Amount</dt>
                <dd className="font-bold">₹{amountInr}</dd>
              </div>
              <div>
                <dt className="text-[#4A586E]">Payment reference</dt>
                <dd className="font-mono font-bold">{data.paymentReference}</dd>
              </div>
              <div>
                <dt className="text-[#4A586E]">Academic session</dt>
                <dd className="font-bold">{data.academicSession}</dd>
              </div>
              <div>
                <dt className="text-[#4A586E]">Payment status</dt>
                <dd className="font-bold text-emerald-800">Verified</dd>
              </div>
              <div>
                <dt className="text-[#4A586E]">Verified at</dt>
                <dd className="font-medium">
                  {data.verifiedAt
                    ? new Date(data.verifiedAt).toLocaleString("en-IN")
                    : "Verified"}
                </dd>
              </div>
            </dl>

            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
              {MANDATORY_FORM_PURCHASE_DISCLAIMER}
            </p>

            <div className="no-print flex flex-wrap items-center gap-3 pt-1">
              {data.applicationSubmitted ? (
                <p className="text-xs font-semibold text-emerald-900">
                  Your Admission Form has already been submitted for this purchase.
                </p>
              ) : (
                <Link
                  href="/admissions/apply"
                  className="sps-btn sps-btn-primary inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#102B52] px-6 py-3 text-sm font-bold text-white hover:bg-[#1D4F91]"
                >
                  <span>Complete Admission Form</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={() => window.print()}
                className="min-h-11"
              >
                <Printer className="h-4 w-4" />
                <span>Print Receipt</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {isReview && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 space-y-2">
          <div className="flex items-center gap-2 text-amber-950">
            <AlertTriangle className="h-5 w-5 text-amber-700" />
            <h2 className="font-heading text-lg font-bold">
              Form Purchase Under School Office Review
            </h2>
          </div>
          <p className="text-sm text-amber-900">
            Your submitted UPI reference is awaiting bank-record verification by the
            School Office. The Online Admission Form unlocks automatically once verified.
          </p>
        </div>
      )}

      {!isPaid && !isReview && !isFailedOrExpired && (
        <div className="rounded-xl border border-[#B3AA96] bg-[#EFECE4] p-5 space-y-4">
          <div className="flex items-center gap-2 text-[#102B52]">
            <Clock className="h-5 w-5 text-[#1D4F91]" />
            <h2 className="font-heading text-lg font-bold">
              {data.isDirectUpi
                ? `Pay ₹${amountInr} Admission Form Fee via UPI`
                : "Awaiting Payment Confirmation"}
            </h2>
          </div>

          {data.isDirectUpi ? (
            <div className="space-y-4">
              {data.directUpi?.configured && data.directUpi.upiIntentUrl ? (
                <div className="rounded-xl border border-[#DBD5C9] bg-white p-4 space-y-3">
                  <div className="text-xs sm:text-sm text-[#102B52] space-y-1">
                    <div>
                      <strong>Payee:</strong> {data.directUpi.payeeName}
                    </div>
                    <div>
                      <strong>UPI ID:</strong>{" "}
                      <span className="font-mono font-bold">
                        {data.directUpi.vpa}
                      </span>
                    </div>
                    <div>
                      <strong>Amount:</strong> ₹{amountInr} INR
                    </div>
                  </div>
                  <a
                    href={data.directUpi.upiIntentUrl}
                    className="sps-btn sps-btn-primary inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-sm font-bold text-white"
                  >
                    <span>Pay ₹{amountInr} via UPI App</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              ) : (
                <p className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                  Direct UPI ID is not yet set in Vercel (<code>DIRECT_UPI_VPA</code>). If you paid ₹{amountInr} at the School Office UPI counter, enter your UTR reference below for verification.
                </p>
              )}

              <form onSubmit={handleUtrSubmit} className="space-y-3 border-t border-[#DBD5C9] pt-4">
                <label
                  htmlFor="direct_utr_input"
                  className="block text-xs font-bold text-[#102B52]"
                >
                  Enter 12-digit UPI UTR / Transaction Reference Number{" "}
                  <span className="text-red-600">*</span>
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="direct_utr_input"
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
                    className="min-h-11 flex-1 rounded-xl border border-[#9E947E] bg-white px-3.5 py-2 text-base sm:text-sm font-mono text-[#102B52]"
                  />
                  <Button
                    type="submit"
                    disabled={utrSubmitting}
                    className="min-h-11"
                  >
                    {utrSubmitting ? "Submitting…" : "Submit UTR for Verification"}
                  </Button>
                </div>
                {utrError && (
                  <p className="text-xs font-semibold text-red-700">{utrError}</p>
                )}
                <p className="text-[11px] text-[#4A586E]">
                  Submitting a UTR marks your purchase for School Office bank-statement verification. The admission form unlocks automatically once verified by the School Office, and a confirmation email will be sent to your registered email address.
                </p>
              </form>
            </div>
          ) : (
            <p className="text-sm text-[#2B384A]">
              We are still verifying your payment. Please wait for confirmation before attempting another payment.
            </p>
          )}
        </div>
      )}

      {isFailedOrExpired && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 space-y-3">
          <div className="flex items-center gap-2 text-red-900">
            <XCircle className="h-5 w-5 text-red-700" />
            <h2 className="font-heading text-lg font-bold">
              Payment {data.status === "expired" ? "Expired" : "Failed"}
            </h2>
          </div>
          <p className="text-sm text-red-800">
            This form purchase did not complete. You can safely initiate a new form
            purchase without duplicate application creation.
          </p>
          <Link
            href="/admissions/apply"
            className="sps-btn inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-sm font-bold text-white"
          >
            <span>Return to Purchase Admission Form</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-2">
        <Button type="button" variant="outline" onClick={fetchStatus}>
          <RefreshCw className="h-4 w-4" />
          <span>Refresh Status</span>
        </Button>
        <Link
          href="/contact"
          className="text-xs font-semibold text-[#1D4F91] underline"
        >
          Need help? Contact School Office
        </Link>
      </div>
    </div>
  );
}
