"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import type {
  AdmissionPaymentOrder,
  PaymentEnvironment,
  PaymentStatus,
} from "@/lib/types";

export type TransactionViewMode =
  | "all"
  | "pending"
  | "successful"
  | "under_review"
  | "failed"
  | "reconciliation";

const STATUS_BADGE: Record<PaymentStatus, string> = {
  created: "bg-slate-100 text-slate-700 border-slate-200",
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  under_review: "bg-orange-50 text-orange-800 border-orange-200",
  manual_verification_required: "bg-rose-50 text-rose-800 border-rose-200",
  paid: "bg-emerald-50 text-emerald-800 border-emerald-200",
  failed: "bg-red-50 text-red-800 border-red-200",
  expired: "bg-stone-100 text-stone-700 border-stone-200",
};

function formatAge(createdAt: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(createdAt).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ${mins % 60}m`;
  return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
}

export function AdminPaymentTransactionsClient({
  orders,
  mode,
  title,
  subtitle,
  defaultEnv,
  canReconcile,
}: {
  orders: AdmissionPaymentOrder[];
  mode: TransactionViewMode;
  title: string;
  subtitle: string;
  defaultEnv: PaymentEnvironment;
  canReconcile: boolean;
}) {
  const router = useRouter();
  const [envFilter, setEnvFilter] = useState<PaymentEnvironment>(defaultEnv);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [classFilter, setClassFilter] = useState<string>("ALL");
  const [verificationFilter, setVerificationFilter] = useState<string>("ALL");
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Manual reconciliation modal state
  const [reconcileOrder, setReconcileOrder] =
    useState<AdmissionPaymentOrder | null>(null);
  const [decision, setDecision] = useState<"VERIFY" | "REJECT">("VERIFY");
  const [reason, setReason] = useState("");
  const [checks, setChecks] = useState({
    amountMatches: false,
    recipientMatches: false,
    utrMatches: false,
    notDuplicate: false,
    settledInBank: false,
  });
  const [submittingReconcile, setSubmittingReconcile] = useState(false);

  const uniqueClasses = useMemo(() => {
    const s = new Set<string>();
    orders.forEach((o) => s.add(o.applying_class));
    return Array.from(s);
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (o.payment_environment !== envFilter) return false;

      if (mode === "pending" && o.payment_status !== "created" && o.payment_status !== "pending") {
        return false;
      }
      if (mode === "successful" && o.payment_status !== "paid") {
        return false;
      }
      if (
        mode === "under_review" &&
        o.payment_status !== "under_review" &&
        o.payment_status !== "manual_verification_required"
      ) {
        return false;
      }
      if (mode === "failed" && o.payment_status !== "failed" && o.payment_status !== "expired") {
        return false;
      }
      if (
        mode === "reconciliation" &&
        o.payment_status !== "under_review" &&
        o.payment_status !== "manual_verification_required" &&
        o.payment_status !== "pending"
      ) {
        return false;
      }

      if (statusFilter !== "ALL" && o.payment_status !== statusFilter) return false;
      if (classFilter !== "ALL" && o.applying_class !== classFilter) return false;
      if (verificationFilter !== "ALL" && o.verification_type !== verificationFilter) {
        return false;
      }

      if (q) {
        const haystack = [
          o.payment_reference,
          o.gateway_order_id ?? "",
          o.gateway_client_order_id,
          o.utr_reference ?? "",
          o.admission_application_id ?? "",
          o.applying_class,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [orders, envFilter, mode, statusFilter, classFilter, verificationFilter, search]);

  const handleCheckGatewayStatus = async (order: AdmissionPaymentOrder) => {
    setCheckingId(order.id);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/payments/check-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentOrderId: order.id }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        paymentStatus?: string;
        gatewayStatus?: string;
      };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error || "Unable to verify status with gateway.",
        });
      } else {
        setFeedback({
          type: "ok",
          text: `Gateway status for ${order.payment_reference}: ${json.gatewayStatus} -> ${json.paymentStatus}`,
        });
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Network error checking gateway status." });
    } finally {
      setCheckingId(null);
    }
  };

  const openReconcileModal = (
    order: AdmissionPaymentOrder,
    initialDecision: "VERIFY" | "REJECT"
  ) => {
    setReconcileOrder(order);
    setDecision(initialDecision);
    setReason("");
    setChecks({
      amountMatches: false,
      recipientMatches: false,
      utrMatches: false,
      notDuplicate: false,
      settledInBank: false,
    });
  };

  const submitReconciliation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reconcileOrder) return;
    setSubmittingReconcile(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/payments/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentOrderId: reconcileOrder.id,
          decision,
          reason,
          bankConfirmedChecks: decision === "VERIFY" ? checks : undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        paymentStatus?: string;
      };
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error || "Reconciliation failed.",
        });
      } else {
        setFeedback({
          type: "ok",
          text: `${reconcileOrder.payment_reference} updated to ${json.paymentStatus}.`,
        });
        setReconcileOrder(null);
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Network error submitting reconciliation." });
    } finally {
      setSubmittingReconcile(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#102B52]">{title}</h1>
          <p className="mt-1 text-sm text-[#475569]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border ${
              envFilter === "sandbox"
                ? "bg-amber-50 text-amber-900 border-amber-300"
                : "bg-emerald-50 text-emerald-900 border-emerald-300"
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            {envFilter === "sandbox"
              ? "SANDBOX - TEST TRANSACTIONS"
              : "LIVE - REAL COLLECTIONS"}
          </span>

          <div className="inline-flex rounded-lg border border-[#DBD5C9] bg-[#FAF8F4] p-0.5">
            {(["live", "sandbox"] as const).map((env) => (
              <button
                key={env}
                type="button"
                onClick={() => setEnvFilter(env)}
                className={`sps-btn min-h-11 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  envFilter === env
                    ? "bg-[#102B52] text-white"
                    : "text-[#475569] hover:text-[#102B52]"
                }`}
              >
                {env === "live" ? "Live" : "Sandbox"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {feedback ? (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="sps-btn-icon min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg"
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Search & Filters */}
      <div className="rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference, order ID, UTR..."
              className="min-h-11 w-full rounded-lg border border-[#DBD5C9] bg-white pl-9 pr-3 text-base sm:text-sm text-[#102B52] focus:border-[#102B52] focus:outline-none"
            />
          </div>

          {mode === "all" ? (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[#DBD5C9] bg-white px-3 text-base sm:text-sm text-[#102B52]"
              aria-label="Filter by payment status"
            >
              <option value="ALL">All Statuses</option>
              <option value="created">Created</option>
              <option value="pending">Pending</option>
              <option value="under_review">Under Review</option>
              <option value="manual_verification_required">Manual Verification Required</option>
              <option value="paid">Paid (Verified)</option>
              <option value="failed">Failed</option>
              <option value="expired">Expired</option>
            </select>
          ) : null}

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="min-h-11 w-full rounded-lg border border-[#DBD5C9] bg-white px-3 text-base sm:text-sm text-[#102B52]"
            aria-label="Filter by class"
          >
            <option value="ALL">All Classes</option>
            {uniqueClasses.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>

          <select
            value={verificationFilter}
            onChange={(e) => setVerificationFilter(e.target.value)}
            className="min-h-11 w-full rounded-lg border border-[#DBD5C9] bg-white px-3 text-base sm:text-sm text-[#102B52]"
            aria-label="Filter by verification type"
          >
            <option value="ALL">All Verification Types</option>
            <option value="PENDING">Pending</option>
            <option value="AUTOMATIC_PG">Automatic PG</option>
            <option value="MANUAL_BANK_VERIFIED">Manual Bank Verified</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
        <div className="text-xs text-[#64748B]">
          Showing <span className="font-semibold text-[#102B52]">{filtered.length}</span>{" "}
          transaction{filtered.length === 1 ? "" : "s"} in{" "}
          <span className="font-semibold uppercase">{envFilter}</span> mode.
        </div>
      </div>

      {/* Transactions Table */}
      <div className="overflow-x-auto rounded-xl border border-[#DBD5C9] bg-[#FAF8F4]">
        <table className="w-full min-w-[920px] text-left text-sm">
          <thead className="border-b border-[#DBD5C9] bg-[#EFECE4] text-xs uppercase tracking-wider text-[#102B52]">
            <tr>
              <th className="px-4 py-3 font-semibold">Payment Ref</th>
              <th className="px-4 py-3 font-semibold">Class / Session</th>
              <th className="px-4 py-3 font-semibold">Gateway Order</th>
              <th className="px-4 py-3 font-semibold">Amount</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Verification</th>
              <th className="px-4 py-3 font-semibold">Age / Created</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DBD5C9]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                  No payment transactions match the current filters.
                </td>
              </tr>
            ) : (
              filtered.map((o) => {
                const canShowReconcile =
                  canReconcile &&
                  (o.payment_status === "under_review" ||
                    o.payment_status === "manual_verification_required" ||
                    o.payment_status === "pending");

                return (
                  <tr key={o.id} className="hover:bg-[#EFECE4]/50">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/payments/transactions/${o.id}`}
                        className="font-mono text-xs font-semibold text-[#1D4F91] hover:underline"
                      >
                        {o.payment_reference}
                      </Link>
                      {o.utr_reference ? (
                        <div className="mt-0.5 text-xs text-[#64748B]">
                          UTR: <span className="font-mono">{o.utr_reference}</span>
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#102B52]">
                      <div className="font-medium">{o.applying_class}</div>
                      <div className="text-[#64748B]">{o.academic_session}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#475569]">
                      {o.gateway_order_id || "-"}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#102B52]">
                      ₹{(o.amount_paise / 100).toFixed(0)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          STATUS_BADGE[o.payment_status]
                        }`}
                      >
                        {o.payment_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#475569]">
                      {o.verification_type}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#64748B]">
                      <div>{formatAge(o.created_at)} ago</div>
                      <div>{new Date(o.created_at).toLocaleDateString("en-IN")}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Link
                          href={`/admin/payments/transactions/${o.id}`}
                          className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#DBD5C9] bg-white px-3 text-xs font-semibold text-[#102B52] hover:bg-[#EFECE4]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </Link>
                        {canReconcile && o.payment_status !== "paid" ? (
                          <button
                            type="button"
                            disabled={checkingId === o.id}
                            onClick={() => handleCheckGatewayStatus(o)}
                            className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#DBD5C9] bg-white px-3 text-xs font-semibold text-[#102B52] hover:bg-[#EFECE4] disabled:opacity-50"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${
                                checkingId === o.id ? "animate-spin" : ""
                              }`}
                            />
                            Sync
                          </button>
                        ) : null}
                        {canShowReconcile ? (
                          <button
                            type="button"
                            onClick={() => openReconcileModal(o, "VERIFY")}
                            className="sps-btn-primary inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#102B52] px-3 text-xs font-semibold text-white"
                          >
                            <Scale className="h-3.5 w-3.5 text-[#D9A441]" />
                            Reconcile
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Manual Reconciliation Modal */}
      {reconcileOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#102B52]">
                  Manual Bank Reconciliation
                </h2>
                <p className="mt-1 font-mono text-xs text-[#475569]">
                  {reconcileOrder.payment_reference} • ₹
                  {(reconcileOrder.amount_paise / 100).toFixed(2)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReconcileOrder(null)}
                className="sps-btn-icon min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-[#DBD5C9] bg-white text-[#102B52]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitReconciliation} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDecision("VERIFY")}
                  className={`sps-btn min-h-11 rounded-lg border px-3 text-sm font-semibold flex items-center justify-center gap-2 ${
                    decision === "VERIFY"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                      : "border-[#DBD5C9] bg-white text-[#475569]"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Verify & Mark Paid
                </button>
                <button
                  type="button"
                  onClick={() => setDecision("REJECT")}
                  className={`sps-btn min-h-11 rounded-lg border px-3 text-sm font-semibold flex items-center justify-center gap-2 ${
                    decision === "REJECT"
                      ? "border-red-600 bg-red-50 text-red-900"
                      : "border-[#DBD5C9] bg-white text-[#475569]"
                  }`}
                >
                  <XCircle className="h-4 w-4" />
                  Reject Claim
                </button>
              </div>

              {decision === "VERIFY" ? (
                <div className="space-y-2.5 rounded-xl border border-[#DBD5C9] bg-white p-4">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#102B52]">
                    <ShieldCheck className="h-4 w-4 text-[#D9A441]" />
                    Mandatory 5-Point Bank Statement Verification
                  </div>
                  {(
                    [
                      ["amountMatches", "Exact ₹100.00 INR received in bank statement"],
                      ["recipientMatches", "Recipient matches Sigma Public School bank account"],
                      ["utrMatches", "UTR / Transaction Reference matches bank credit entry"],
                      ["notDuplicate", "Confirmed not already used for another application"],
                      ["settledInBank", "Funds settled (not pending or reversed)"],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-[#102B52]"
                    >
                      <input
                        type="checkbox"
                        checked={checks[key]}
                        onChange={(e) =>
                          setChecks((prev) => ({ ...prev, [key]: e.target.checked }))
                        }
                        className="h-5 w-5 rounded border-[#B3AA96] accent-[#102B52]"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              ) : null}

              <div>
                <label className="block text-sm font-semibold text-[#102B52]">
                  Audit Reason (mandatory, min 5 chars)
                </label>
                <textarea
                  required
                  minLength={5}
                  maxLength={500}
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter bank statement ref, date, and verification notes..."
                  className="mt-1.5 w-full rounded-lg border border-[#DBD5C9] bg-white p-3 text-base sm:text-sm text-[#102B52] focus:border-[#102B52] focus:outline-none"
                />
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setReconcileOrder(null)}
                  className="sps-btn min-h-11 rounded-lg border border-[#DBD5C9] bg-white px-4 text-sm font-semibold text-[#475569]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReconcile}
                  className="sps-btn-primary min-h-11 rounded-lg bg-[#102B52] px-5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {submittingReconcile
                    ? "Saving..."
                    : decision === "VERIFY"
                      ? "Confirm Bank Verification"
                      : "Reject Payment Claim"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
