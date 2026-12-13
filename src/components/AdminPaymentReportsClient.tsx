"use client";

import { useState } from "react";
import { Download, FileBarChart2 } from "lucide-react";
import type { PaymentEnvironment } from "@/lib/types";

export function AdminPaymentReportsClient({
  defaultEnv,
  canExport,
}: {
  defaultEnv: PaymentEnvironment;
  canExport: boolean;
}) {
  const [environment, setEnvironment] = useState<PaymentEnvironment>(defaultEnv);
  const [status, setStatus] = useState("ALL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const downloadUrl = (() => {
    const params = new URLSearchParams();
    params.set("environment", environment);
    params.set("status", status);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    return `/api/admin/payments/reports?${params.toString()}`;
  })();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#102B52] flex items-center gap-2">
          <FileBarChart2 className="h-6 w-6 text-[#D9A441]" />
          Payment Reports
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Export formula-sanitized CSV reconciliation reports separated by environment.
        </p>
      </div>

      <div className="max-w-2xl rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-[#102B52]">
              Environment
            </label>
            <select
              value={environment}
              onChange={(e) => setEnvironment(e.target.value as PaymentEnvironment)}
              className="mt-1.5 min-h-11 w-full rounded-lg border border-[#DBD5C9] bg-white px-3 text-base sm:text-sm text-[#102B52]"
            >
              <option value="live">Live (Real Collections)</option>
              <option value="sandbox">Sandbox (Test Transactions)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#102B52]">
              Payment Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-lg border border-[#DBD5C9] bg-white px-3 text-base sm:text-sm text-[#102B52]"
            >
              <option value="ALL">All Statuses</option>
              <option value="paid">Paid (Verified Only)</option>
              <option value="under_review">Under Review</option>
              <option value="manual_verification_required">Manual Verification Required</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#102B52]">
              From Date
            </label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-lg border border-[#DBD5C9] bg-white px-3 text-base sm:text-sm text-[#102B52]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#102B52]">
              To Date
            </label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-lg border border-[#DBD5C9] bg-white px-3 text-base sm:text-sm text-[#102B52]"
            />
          </div>
        </div>

        <div className="pt-2">
          {canExport ? (
            <a
              href={downloadUrl}
              className="sps-btn-primary inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#102B52] px-5 text-sm font-semibold text-white"
            >
              <Download className="h-4 w-4 text-[#D9A441]" />
              Download CSV Report
            </a>
          ) : (
            <p className="text-sm text-[#64748B]">
              CSV exports require `SUPER_ADMIN` or `SCHOOL_ADMIN` role.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
