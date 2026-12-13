"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";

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
  accessToken: string | null;
  error?: string;
}

export function PaymentStatusClient({ reference }: { reference: string }) {
  const [data, setData] = useState<PaymentStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStatus = useCallback(async () => {
    if (!reference) {
      setError("Missing payment reference.");
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(
        `/api/admissions/payments/${encodeURIComponent(reference)}`,
        { cache: "no-store" }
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
    if (data.status !== "created" && data.status !== "pending") return;
    const timer = window.setInterval(fetchStatus, 5000);
    return () => window.clearInterval(timer);
  }, [data, fetchStatus]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] p-8 text-center">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#102B52]" />
        <p className="mt-3 text-sm font-semibold text-[#102B52]">
          Checking server-verified payment status…
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 space-y-4 text-center">
        <XCircle className="mx-auto h-8 w-8 text-red-700" />
        <h2 className="font-heading text-lg font-bold text-red-950">
          Payment Status Unavailable
        </h2>
        <p className="text-sm text-red-800">{error || "Payment record not found."}</p>
        <Link
          href="/admissions/apply"
          className="sps-btn inline-flex min-h-11 items-center justify-center rounded-xl bg-[#102B52] px-5 py-2.5 text-sm font-bold text-white"
        >
          Return to Admission Application
        </Link>
      </div>
    );
  }

  const amountInr = (data.amountPaise / 100).toFixed(2);
  const isPaid = data.status === "paid";
  const isReview =
    data.status === "under_review" ||
    data.status === "manual_verification_required";
  const isFailedOrExpired =
    data.status === "failed" || data.status === "expired";

  return (
    <div className="rounded-2xl border-2 border-[#102B52] bg-[#FAF8F4] p-6 sm:p-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DBD5C9] pb-4">
        <div>
          <p className="text-xs font-bold uppercase text-[#4A586E]">
            Payment Reference
          </p>
          <p className="font-mono text-base font-bold text-[#102B52]">
            {data.paymentReference}
          </p>
        </div>
        <div className="text-right">
          {data.environment === "sandbox" && (
            <span className="mb-1 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
              Sandbox Test Mode
            </span>
          )}
          <div className="font-heading text-xl font-bold text-[#102B52]">
            ₹{amountInr} INR
          </div>
        </div>
      </div>

      {isPaid && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-emerald-900">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-700 animate-success-pop" />
            <h2 className="font-heading text-lg font-bold">
              Payment Received &amp; Verified
            </h2>
          </div>
          <p className="text-sm text-emerald-900">
            Your ₹{amountInr} application processing fee for{" "}
            <strong>{data.applyingClass}</strong> ({data.academicSession}) is verified.
          </p>
          {data.applicationSubmitted ? (
            <p className="text-xs font-semibold text-emerald-800">
              Your Admission Application Form has already been submitted for this payment.
            </p>
          ) : data.accessToken ? (
            <Link
              href={`/admissions/apply?ref=${encodeURIComponent(
                data.paymentReference
              )}&token=${encodeURIComponent(data.accessToken)}`}
              className="sps-btn sps-btn-primary inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#102B52] px-6 py-3 text-sm font-bold text-white hover:bg-[#1D4F91]"
            >
              <span>Continue to Admission Application Form</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : null}
        </div>
      )}

      {isReview && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 space-y-2">
          <div className="flex items-center gap-2 text-amber-950">
            <AlertTriangle className="h-5 w-5 text-amber-700" />
            <h2 className="font-heading text-lg font-bold">
              Payment Under School Office Review
            </h2>
          </div>
          <p className="text-sm text-amber-900">
            Your submitted UPI reference is awaiting bank-record verification by the
            School Office. The application form unlocks automatically once verified.
          </p>
        </div>
      )}

      {!isPaid && !isReview && !isFailedOrExpired && (
        <div className="rounded-xl border border-[#B3AA96] bg-[#EFECE4] p-5 space-y-2">
          <div className="flex items-center gap-2 text-[#102B52]">
            <Clock className="h-5 w-5 text-[#1D4F91]" />
            <h2 className="font-heading text-lg font-bold">
              Awaiting Payment Confirmation
            </h2>
          </div>
          <p className="text-sm text-[#2B384A]">
            Payment is initiated and awaiting gateway/bank confirmation. This page
            updates automatically.
          </p>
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
            This payment session did not complete. You can safely start a fresh payment
            without duplicate application creation.
          </p>
          <Link
            href="/admissions/apply"
            className="sps-btn inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-sm font-bold text-white"
          >
            <span>Try Payment Again</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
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
