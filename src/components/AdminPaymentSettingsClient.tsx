"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Sliders } from "lucide-react";
import type { PaymentEnvironment } from "@/lib/types";

export function AdminPaymentSettingsClient({
  initialFeePaise,
  canEdit,
  configSummary,
}: {
  initialFeePaise: number;
  canEdit: boolean;
  configSummary: {
    provider: string;
    env: PaymentEnvironment;
    liveEnabled: boolean;
    requireManualReview: boolean;
    ready: boolean;
    readyError: string | null;
    directUpiConfigured: boolean;
    youpiConfigured: boolean;
    youpiWebhookConfigured: boolean;
    hasBaseUrl: boolean;
    hasApiKey: boolean;
    hasWebhookSecret: boolean;
    healthStatus: string;
    healthSummary: string | null;
    lastWebhookAt: string | null;
  };
}) {
  const router = useRouter();
  const [feeRupees, setFeeRupees] = useState(String(Math.round(initialFeePaise / 100)));
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const parsedInr = Number(feeRupees);
    if (!Number.isFinite(parsedInr) || parsedInr < 0 || parsedInr > 100000) {
      setFeedback({ type: "err", text: "Enter a valid INR fee amount (0 to 100000)." });
      setSaving(false);
      return;
    }

    try {
      const res = await fetch("/api/admin/payments/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admission_fee_paise: Math.round(parsedInr * 100),
          confirmed: true,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error || "Failed to save settings." });
      } else {
        setFeedback({ type: "ok", text: "Admission application fee updated and audited." });
        setConfirmed(false);
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Network error saving payment settings." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#102B52] flex items-center gap-2">
          <Sliders className="h-6 w-6 text-[#D9A441]" />
          Payment Settings
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Admission fee configuration and non-secret gateway environment status.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#102B52]">
            Admission Application Fee
          </h2>

          {feedback ? (
            <div
              className={`rounded-xl border px-4 py-3 text-sm ${
                feedback.type === "ok"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : "border-red-300 bg-red-50 text-red-900"
              }`}
            >
              {feedback.text}
            </div>
          ) : null}

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#102B52]">
                Application Fee (INR)
              </label>
              <input
                type="number"
                min={0}
                max={100000}
                step={1}
                disabled={!canEdit}
                value={feeRupees}
                onChange={(e) => setFeeRupees(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-[#DBD5C9] bg-white px-3 text-base sm:text-sm text-[#102B52] disabled:bg-[#EFECE4]"
              />
              <p className="mt-1 text-xs text-[#64748B]">
                Stored as {Math.round((Number(feeRupees) || 0) * 100)} paise in{" "}
                <code>school_settings.admission_fee_paise</code>.
              </p>
            </div>

            {canEdit ? (
              <>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-[#102B52]">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                    required
                    className="h-5 w-5 rounded border-[#B3AA96] accent-[#102B52]"
                  />
                  <span>I confirm updating the school admission application fee.</span>
                </label>

                <button
                  type="submit"
                  disabled={saving || !confirmed}
                  className="sps-btn-primary min-h-11 rounded-lg bg-[#102B52] px-5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Fee Configuration"}
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2 text-xs text-[#64748B]">
                <Lock className="h-4 w-4" />
                Only <code>SUPER_ADMIN</code> can modify fee settings.
              </div>
            )}
          </form>
        </div>

        <div className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#102B52]">
              Live Readiness &amp; Runtime Diagnostics
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                configSummary.ready
                  ? configSummary.env === "live"
                    ? "bg-emerald-100 text-emerald-900"
                    : "bg-amber-100 text-amber-900"
                  : "bg-red-100 text-red-900"
              }`}
            >
              {configSummary.ready
                ? configSummary.env === "live"
                  ? "LIVE READY"
                  : "SANDBOX READY"
                : "CONFIG BLOCKED"}
            </span>
          </div>
          {configSummary.readyError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-900">
              {configSummary.readyError}
            </p>
          )}
          <dl className="divide-y divide-[#DBD5C9] text-sm">
            <div className="flex justify-between py-2.5">
              <dt className="text-[#475569]">Active Provider</dt>
              <dd className="font-semibold uppercase text-[#102B52]">
                {configSummary.provider}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#475569]">Active Environment</dt>
              <dd className="font-semibold uppercase text-[#102B52]">
                {configSummary.env}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#475569]">Live Payments Enabled</dt>
              <dd
                className={`font-semibold ${
                  configSummary.liveEnabled ? "text-emerald-800" : "text-amber-800"
                }`}
              >
                {configSummary.liveEnabled ? "ENABLED" : "DISABLED"}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#475569]">Direct UPI Configured</dt>
              <dd className="font-semibold text-[#102B52]">
                {configSummary.directUpiConfigured ? "Configured" : "Not Set"}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#475569]">YouPI-PG Endpoint</dt>
              <dd className="font-semibold text-[#102B52]">
                {configSummary.youpiConfigured ? "Configured" : "Not Set"}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#475569]">YouPI-PG Webhook Secret</dt>
              <dd className="font-semibold text-[#102B52]">
                {configSummary.youpiWebhookConfigured ? "Configured (Server-only)" : "Not Set"}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#475569]">Manual Review Requirement</dt>
              <dd className="font-semibold text-[#102B52]">
                {configSummary.requireManualReview ? "ENABLED" : "OFF"}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#475569]">Gateway Health</dt>
              <dd className="font-semibold text-[#102B52]">
                {configSummary.healthStatus}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#475569]">Last Webhook Received</dt>
              <dd className="font-semibold text-[#102B52]">
                {configSummary.lastWebhookAt
                  ? new Date(configSummary.lastWebhookAt).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })
                  : "None recorded"}
              </dd>
            </div>
          </dl>
          <p className="text-xs text-[#64748B]">
            API keys, webhook secrets, and bank/UPI destination details are never exposed in
            browser responses or source code.
          </p>
        </div>
      </div>
    </div>
  );
}
