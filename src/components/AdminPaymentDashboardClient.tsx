"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import type {
  AdmissionPaymentOrder,
  PaymentAlert,
  PaymentEnvironment,
} from "@/lib/types";

type DatePreset =
  | "today"
  | "yesterday"
  | "7d"
  | "30d"
  | "this_month"
  | "prev_month"
  | "custom";

export function AdminPaymentDashboardClient({
  orders,
  alerts,
  defaultEnv,
  canManageAlerts,
}: {
  orders: AdmissionPaymentOrder[];
  alerts: PaymentAlert[];
  defaultEnv: PaymentEnvironment;
  canManageAlerts: boolean;
}) {
  const router = useRouter();
  const [envFilter, setEnvFilter] = useState<PaymentEnvironment>(defaultEnv);
  const [datePreset, setDatePreset] = useState<DatePreset>("30d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [lastRefreshed, setLastRefreshed] = useState(() =>
    new Date().toLocaleTimeString()
  );
  const [busyAlertId, setBusyAlertId] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );

    return orders.filter((o) => {
      if (o.payment_environment !== envFilter) return false;
      const d = new Date(o.created_at);
      switch (datePreset) {
        case "today":
          return d >= startOfToday;
        case "yesterday": {
          const yStart = new Date(startOfToday);
          yStart.setDate(yStart.getDate() - 1);
          return d >= yStart && d < startOfToday;
        }
        case "7d": {
          const s = new Date(startOfToday);
          s.setDate(s.getDate() - 6);
          return d >= s;
        }
        case "30d": {
          const s = new Date(startOfToday);
          s.setDate(s.getDate() - 29);
          return d >= s;
        }
        case "this_month":
          return (
            d.getFullYear() === now.getFullYear() &&
            d.getMonth() === now.getMonth()
          );
        case "prev_month": {
          const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          return (
            d.getFullYear() === prev.getFullYear() &&
            d.getMonth() === prev.getMonth()
          );
        }
        case "custom": {
          if (customFrom && d < new Date(`${customFrom}T00:00:00`)) return false;
          if (customTo && d > new Date(`${customTo}T23:59:59`)) return false;
          return true;
        }
      }
    });
  }, [orders, envFilter, datePreset, customFrom, customTo]);

  const metrics = useMemo(() => {
    const totalAttempts = filteredOrders.length;
    const verified = filteredOrders.filter((o) => o.payment_status === "paid");
    const verifiedCollectionPaise = verified.reduce(
      (sum, o) => sum + o.amount_paise,
      0
    );
    const pending = filteredOrders.filter(
      (o) => o.payment_status === "created" || o.payment_status === "pending"
    ).length;
    const underReview = filteredOrders.filter(
      (o) => o.payment_status === "under_review"
    ).length;
    const manualRequired = filteredOrders.filter(
      (o) => o.payment_status === "manual_verification_required"
    ).length;
    const failed = filteredOrders.filter(
      (o) => o.payment_status === "failed"
    ).length;
    const expired = filteredOrders.filter(
      (o) => o.payment_status === "expired"
    ).length;

    const bySession = new Map<string, { attempts: number; paid: number }>();
    const byDaily = new Map<string, { attempts: number; paidPaise: number }>();

    for (const o of filteredOrders) {
      const sEntry = bySession.get(o.academic_session) ?? {
        attempts: 0,
        paid: 0,
      };
      sEntry.attempts += 1;
      if (o.payment_status === "paid") sEntry.paid += 1;
      bySession.set(o.academic_session, sEntry);

      const day = o.created_at.slice(0, 10);
      const dEntry = byDaily.get(day) ?? { attempts: 0, paidPaise: 0 };
      dEntry.attempts += 1;
      if (o.payment_status === "paid") dEntry.paidPaise += o.amount_paise;
      byDaily.set(day, dEntry);
    }

    return {
      totalAttempts,
      verifiedCount: verified.length,
      verifiedCollectionInr: (verifiedCollectionPaise / 100).toLocaleString(
        "en-IN",
        { minimumFractionDigits: 2, maximumFractionDigits: 2 }
      ),
      pending,
      underReview,
      manualRequired,
      failed,
      expired,
      bySession: Array.from(bySession.entries()),
      dailySeries: Array.from(byDaily.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-14),
    };
  }, [filteredOrders]);

  const handleAlertAction = async (
    alertId: string,
    status: "ACKNOWLEDGED" | "RESOLVED"
  ) => {
    setBusyAlertId(alertId);
    await fetch("/api/admin/payments/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alertId, status }),
    });
    setBusyAlertId(null);
    router.refresh();
  };

  const openAlerts = alerts.filter((a) => a.status !== "RESOLVED");

  return (
    <div className="space-y-6">
      {/* Header & Environment Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-bold text-[#102B52]">
              Admission Form Fee Collection — Monitoring Dashboard
            </h1>
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase ${
                envFilter === "sandbox"
                  ? "bg-amber-100 text-amber-900 border border-amber-300"
                  : "bg-emerald-100 text-emerald-900 border border-emerald-300"
              }`}
            >
              {envFilter === "sandbox"
                ? "SANDBOX — TEST TRANSACTIONS"
                : "LIVE — REAL COLLECTIONS"}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#4A586E]">
            Last refreshed: {lastRefreshed} • Unverified UTR claims are never
            counted as collected revenue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#B3AA96] bg-[#EFECE4] p-1">
            <button
              type="button"
              onClick={() => setEnvFilter("live")}
              className={`sps-btn rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                envFilter === "live"
                  ? "bg-[#102B52] text-white"
                  : "text-[#102B52]"
              }`}
            >
              Live
            </button>
            <button
              type="button"
              onClick={() => setEnvFilter("sandbox")}
              className={`sps-btn rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                envFilter === "sandbox"
                  ? "bg-amber-600 text-white"
                  : "text-[#102B52]"
              }`}
            >
              Sandbox (Test)
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setLastRefreshed(new Date().toLocaleTimeString());
              router.refresh();
            }}
            className="sps-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#9E947E] bg-[#FAF8F4] px-3.5 py-2 text-xs font-bold text-[#102B52] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Date Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-3">
        {(
          [
            ["today", "Today"],
            ["yesterday", "Yesterday"],
            ["7d", "Last 7 Days"],
            ["30d", "Last 30 Days"],
            ["this_month", "This Month"],
            ["prev_month", "Previous Month"],
            ["custom", "Custom"],
          ] as [DatePreset, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setDatePreset(key)}
            className={`sps-btn rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              datePreset === key
                ? "bg-[#102B52] text-white"
                : "bg-[#EFECE4] text-[#102B52] hover:bg-[#D4CCB9]"
            }`}
          >
            {label}
          </button>
        ))}
        {datePreset === "custom" && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              aria-label="From date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="rounded-lg border border-[#9E947E] bg-white px-2.5 py-1 text-xs"
            />
            <input
              type="date"
              aria-label="To date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="rounded-lg border border-[#9E947E] bg-white px-2.5 py-1 text-xs"
            />
          </div>
        )}
      </div>

      {/* 8 Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-4">
          <div className="flex items-center justify-between text-xs font-bold text-[#4A586E]">
            <span>Total Attempts</span>
            <CreditCard className="h-4 w-4 text-[#1D4F91]" />
          </div>
          <div className="mt-2 font-heading text-2xl font-bold text-[#102B52]">
            {metrics.totalAttempts}
          </div>
        </div>

        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
            <span>Verified Payments</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 font-heading text-2xl font-bold text-emerald-950">
            {metrics.verifiedCount}
          </div>
        </div>

        <div className="rounded-xl border-2 border-[#D9A441] bg-[#FAF8F4] p-4">
          <div className="text-xs font-bold text-[#4A586E]">
            Admission Form Fee Collection (Verified)
          </div>
          <div className="mt-2 font-heading text-2xl font-bold text-[#102B52]">
            ₹{metrics.verifiedCollectionInr}
          </div>
        </div>

        <div className="rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-4">
          <div className="flex items-center justify-between text-xs font-bold text-[#4A586E]">
            <span>Pending</span>
            <Clock className="h-4 w-4 text-[#1D4F91]" />
          </div>
          <div className="mt-2 font-heading text-2xl font-bold text-[#102B52]">
            {metrics.pending}
          </div>
        </div>

        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
          <div className="text-xs font-bold text-amber-900">Under Review</div>
          <div className="mt-2 font-heading text-2xl font-bold text-amber-950">
            {metrics.underReview}
          </div>
        </div>

        <div className="rounded-xl border border-amber-400 bg-amber-50 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-amber-950">
            <span>Manual Verification Required</span>
            <ShieldAlert className="h-4 w-4 text-amber-700" />
          </div>
          <div className="mt-2 font-heading text-2xl font-bold text-amber-950">
            {metrics.manualRequired}
          </div>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-center justify-between text-xs font-bold text-red-900">
            <span>Failed Payments</span>
            <XCircle className="h-4 w-4 text-red-700" />
          </div>
          <div className="mt-2 font-heading text-2xl font-bold text-red-950">
            {metrics.failed}
          </div>
        </div>

        <div className="rounded-xl border border-[#B3AA96] bg-[#EFECE4] p-4">
          <div className="text-xs font-bold text-[#4A586E]">Expired Orders</div>
          <div className="mt-2 font-heading text-2xl font-bold text-[#102B52]">
            {metrics.expired}
          </div>
        </div>
      </div>

      {/* Charts: Daily Volume & Academic Session Breakdown */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-5 space-y-4">
          <h2 className="font-heading text-base font-bold text-[#102B52]">
            Daily Payment Attempts vs Verified Collections
          </h2>
          {metrics.dailySeries.length === 0 ? (
            <p className="text-xs text-[#4A586E]">
              No transactions recorded for this environment and date range.
            </p>
          ) : (
            <div className="space-y-2.5">
              {metrics.dailySeries.map(([day, val]) => (
                <div key={day} className="grid grid-cols-12 items-center gap-2 text-xs">
                  <span className="col-span-3 font-mono text-[#4A586E]">{day}</span>
                  <div className="col-span-6 h-3 rounded-full bg-[#EFECE4] overflow-hidden">
                    <div
                      className="h-full bg-[#102B52]"
                      style={{
                        width: `${Math.min(100, val.attempts * 20)}%`,
                      }}
                    />
                  </div>
                  <span className="col-span-3 text-right font-semibold text-[#102B52]">
                    {val.attempts} att / ₹{(val.paidPaise / 100).toFixed(0)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-5 space-y-4">
          <h2 className="font-heading text-base font-bold text-[#102B52]">
            Volume by Academic Session
          </h2>
          {metrics.bySession.length === 0 ? (
            <p className="text-xs text-[#4A586E]">No session records yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {metrics.bySession.map(([sess, sVal]) => (
                <li
                  key={sess}
                  className="flex items-center justify-between rounded-lg border border-[#DBD5C9] bg-[#EFECE4] px-3 py-2"
                >
                  <strong className="text-[#102B52]">{sess}</strong>
                  <span>
                    {sVal.attempts} attempts • <strong>{sVal.paid}</strong> paid
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="pt-2 flex flex-wrap gap-2">
            <Link
              href="/admin/payments/reconciliation"
              className="sps-btn rounded-lg bg-[#102B52] px-3 py-2 text-xs font-bold text-white"
            >
              Open Reconciliation
            </Link>
            <Link
              href="/admin/payments/transactions"
              className="sps-btn rounded-lg border border-[#102B52] px-3 py-2 text-xs font-bold text-[#102B52]"
            >
              All Transactions
            </Link>
          </div>
        </div>
      </div>

      {/* Admin Payment Alerts */}
      <div className="rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-700" />
          <h2 className="font-heading text-base font-bold text-[#102B52]">
            Active Payment Alerts ({openAlerts.length})
          </h2>
        </div>
        {openAlerts.length === 0 ? (
          <p className="text-xs text-[#4A586E]">No open payment alerts.</p>
        ) : (
          <div className="space-y-2.5">
            {openAlerts.map((al) => (
              <div
                key={al.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DBD5C9] bg-[#EFECE4] p-3 text-xs"
              >
                <div>
                  <span
                    className={`mr-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      al.severity === "CRITICAL"
                        ? "bg-red-100 text-red-900"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {al.severity}
                  </span>
                  <strong className="text-[#102B52]">{al.title}</strong>
                  <p className="mt-1 text-[#2B384A]">{al.description}</p>
                </div>
                {canManageAlerts && (
                  <div className="flex gap-2">
                    {al.status === "OPEN" && (
                      <button
                        type="button"
                        disabled={busyAlertId === al.id}
                        onClick={() => handleAlertAction(al.id, "ACKNOWLEDGED")}
                        className="sps-btn rounded-lg border border-[#102B52] bg-white px-2.5 py-1.5 font-bold text-[#102B52] cursor-pointer"
                      >
                        Acknowledge
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyAlertId === al.id}
                      onClick={() => handleAlertAction(al.id, "RESOLVED")}
                      className="sps-btn rounded-lg bg-emerald-700 px-2.5 py-1.5 font-bold text-white cursor-pointer"
                    >
                      Resolve
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
