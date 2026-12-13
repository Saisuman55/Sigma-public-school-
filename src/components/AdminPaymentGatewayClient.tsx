"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, CheckCircle2, RefreshCw, ShieldAlert } from "lucide-react";
import type { PaymentEnvironment, PaymentGatewayHealthLog } from "@/lib/types";

export function AdminPaymentGatewayClient({
  logs,
  currentConfig,
}: {
  logs: PaymentGatewayHealthLog[];
  currentConfig: {
    env: PaymentEnvironment;
    liveEnabled: boolean;
    hasBaseUrl: boolean;
    hasApiKey: boolean;
    hasWebhookSecret: boolean;
    requireManualReview: boolean;
  };
}) {
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const handleHealthCheck = async () => {
    setRunning(true);
    setResultMsg(null);
    try {
      const res = await fetch("/api/admin/payments/health", { method: "POST" });
      const json = (await res.json().catch(() => ({}))) as {
        healthStatus?: string;
        latencyMs?: number | null;
        errorSummary?: string;
        error?: string;
      };
      if (!res.ok) {
        setResultMsg(json.error || "Health check failed.");
      } else {
        setResultMsg(
          `Status: ${json.healthStatus} (${json.latencyMs ?? "-"} ms) ${json.errorSummary || ""}`
        );
        router.refresh();
      }
    } catch {
      setResultMsg("Network error running gateway health check.");
    } finally {
      setRunning(false);
    }
  };

  const latest = logs[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#102B52] flex items-center gap-2">
            <Activity className="h-6 w-6 text-[#D9A441]" />
            Gateway Health
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Connectivity, configuration readiness, and response latency for UPI Gateway.
          </p>
        </div>

        <button
          type="button"
          disabled={running}
          onClick={handleHealthCheck}
          className="sps-btn-primary inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#102B52] px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 text-[#D9A441] ${running ? "animate-spin" : ""}`} />
          {running ? "Checking..." : "Run Health Check"}
        </button>
      </div>

      {resultMsg ? (
        <div className="rounded-xl border border-[#D9A441] bg-[#FAF8F4] px-4 py-3 text-sm text-[#102B52]">
          {resultMsg}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] p-4">
          <div className="text-xs font-semibold uppercase text-[#64748B]">Environment</div>
          <div className="mt-1 text-lg font-bold uppercase text-[#102B52]">
            {currentConfig.env}
          </div>
          <div className="mt-1 text-xs text-[#475569]">
            Live Enabled: {currentConfig.liveEnabled ? "YES" : "NO (Locked)"}
          </div>
        </div>

        <div className="rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] p-4">
          <div className="text-xs font-semibold uppercase text-[#64748B]">Latest Status</div>
          <div className="mt-1 text-lg font-bold text-[#102B52]">
            {latest?.health_status ?? "NOT CHECKED"}
          </div>
          <div className="mt-1 text-xs text-[#475569]">
            Latency: {latest?.latency_ms != null ? `${latest.latency_ms} ms` : "-"}
          </div>
        </div>

        <div className="rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] p-4">
          <div className="text-xs font-semibold uppercase text-[#64748B]">
            Server Credentials
          </div>
          <div className="mt-2 space-y-1 text-xs">
            <div className="flex items-center gap-1.5">
              {currentConfig.hasBaseUrl && currentConfig.hasApiKey ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
              )}
              <span>API URL & Merchant Key</span>
            </div>
            <div className="flex items-center gap-1.5">
              {currentConfig.hasWebhookSecret ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
              )}
              <span>Webhook HMAC Secret</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] p-4">
          <div className="text-xs font-semibold uppercase text-[#64748B]">
            Manual Review Guard
          </div>
          <div className="mt-1 text-lg font-bold text-[#102B52]">
            {currentConfig.requireManualReview ? "ENABLED" : "AUTOMATIC"}
          </div>
          <div className="mt-1 text-xs text-[#475569]">
            Generic UPI claims require bank verification
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#DBD5C9] bg-[#FAF8F4]">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-[#DBD5C9] bg-[#EFECE4] text-xs uppercase tracking-wider text-[#102B52]">
            <tr>
              <th className="px-4 py-3 font-semibold">Checked At</th>
              <th className="px-4 py-3 font-semibold">Environment</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Latency</th>
              <th className="px-4 py-3 font-semibold">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DBD5C9]">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#64748B]">
                  No health checks logged yet. Click &quot;Run Health Check&quot; above.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#EFECE4]/50">
                  <td className="px-4 py-3 text-xs text-[#475569]">
                    {new Date(log.checked_at).toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3 text-xs uppercase text-[#102B52]">
                    {log.environment}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-[#102B52]">
                    {log.health_status}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#475569]">
                    {log.latency_ms != null ? `${log.latency_ms} ms` : "-"}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#64748B]">
                    {log.error_summary || "OK"}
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
