"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, ShieldAlert, Webhook } from "lucide-react";
import type { AdmissionPaymentEvent } from "@/lib/types";

export function AdminPaymentWebhooksClient({
  events,
  canRetry,
}: {
  events: AdmissionPaymentEvent[];
  canRetry: boolean;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<string>("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === "ALL") return events;
    if (filter === "INVALID") {
      return events.filter((e) => e.verification_result !== "VALID");
    }
    return events.filter((e) => e.processing_status === filter);
  }, [events, filter]);

  const handleRetry = async (eventId: string) => {
    setBusyId(eventId);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/payments/webhooks/retry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        paymentStatus?: string;
      };
      if (!res.ok) {
        setMessage(json.error || "Unable to reprocess webhook event.");
      } else {
        setMessage(`Reprocessed successfully. Order status: ${json.paymentStatus}`);
        router.refresh();
      }
    } catch {
      setMessage("Network error while retrying webhook event.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#102B52] flex items-center gap-2">
            <Webhook className="h-6 w-6 text-[#D9A441]" />
            Webhook Monitoring
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Signature verification, replay protection, and idempotent reprocessing logs.
          </p>
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="min-h-11 rounded-lg border border-[#DBD5C9] bg-[#FAF8F4] px-3 text-base sm:text-sm text-[#102B52]"
          aria-label="Filter webhook events"
        >
          <option value="ALL">All Events ({events.length})</option>
          <option value="PROCESSED">Processed</option>
          <option value="DUPLICATE">Duplicates</option>
          <option value="FAILED">Failed</option>
          <option value="QUARANTINED">Quarantined</option>
          <option value="INVALID">Invalid Signature / Expired</option>
        </select>
      </div>

      {message ? (
        <div className="rounded-xl border border-[#D9A441] bg-[#FAF8F4] px-4 py-3 text-sm text-[#102B52]">
          {message}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-[#DBD5C9] bg-[#FAF8F4]">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b border-[#DBD5C9] bg-[#EFECE4] text-xs uppercase tracking-wider text-[#102B52]">
            <tr>
              <th className="px-4 py-3 font-semibold">Received</th>
              <th className="px-4 py-3 font-semibold">Event / Order ID</th>
              <th className="px-4 py-3 font-semibold">Environment</th>
              <th className="px-4 py-3 font-semibold">Signature</th>
              <th className="px-4 py-3 font-semibold">Processing</th>
              <th className="px-4 py-3 font-semibold">Retries</th>
              <th className="px-4 py-3 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DBD5C9]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-[#64748B]">
                  No webhook events recorded yet.
                </td>
              </tr>
            ) : (
              filtered.map((ev) => (
                <tr key={ev.id} className="hover:bg-[#EFECE4]/50">
                  <td className="px-4 py-3 text-xs text-[#475569]">
                    {new Date(ev.received_at).toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs font-semibold text-[#102B52]">
                      {ev.event_type}
                    </div>
                    <div className="font-mono text-xs text-[#64748B]">
                      {ev.gateway_order_id}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs uppercase text-[#475569]">
                    {ev.payment_environment}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        ev.verification_result === "VALID"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-red-200 bg-red-50 text-red-800"
                      }`}
                    >
                      {ev.verification_result !== "VALID" ? (
                        <ShieldAlert className="h-3 w-3" />
                      ) : null}
                      {ev.verification_result}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-[#102B52]">
                    {ev.processing_status}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#475569]">{ev.retry_count}</td>
                  <td className="px-4 py-3 text-right">
                    {canRetry &&
                    ev.verification_result === "VALID" &&
                    ev.payment_order_id ? (
                      <button
                        type="button"
                        disabled={busyId === ev.id}
                        onClick={() => handleRetry(ev.id)}
                        className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#DBD5C9] bg-white px-3 text-xs font-semibold text-[#102B52] hover:bg-[#EFECE4] disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${
                            busyId === ev.id ? "animate-spin" : ""
                          }`}
                        />
                        Retry Event
                      </button>
                    ) : (
                      <span className="text-xs text-[#94A3B8]">-</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
