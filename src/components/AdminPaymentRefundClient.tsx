"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, RotateCcw } from "lucide-react";
import type { AdmissionPaymentOrder, RefundStatus } from "@/lib/types";

export function AdminPaymentRefundClient({
  order,
  canManage,
}: {
  order: AdmissionPaymentOrder;
  canManage: boolean;
}) {
  const router = useRouter();
  const [duplicateFlag, setDuplicateFlag] = useState(
    Boolean(order.duplicate_debit_flagged)
  );
  const [investigationNotes, setInvestigationNotes] = useState(
    order.investigation_notes || ""
  );
  const [refundStatus, setRefundStatus] = useState<RefundStatus>(
    order.refund_status || "none"
  );
  const [refundRef, setRefundRef] = useState(order.refund_reference || "");
  const [refundInr, setRefundInr] = useState(
    String(Math.round((order.refund_amount_paise ?? 0) / 100))
  );
  const [refundNotes, setRefundNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/payments/refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentOrderId: order.id,
          duplicateDebitFlagged: duplicateFlag,
          investigationNotes,
          refundStatus,
          refundReference: refundRef,
          refundAmountPaise: Math.max(0, Math.round((Number(refundInr) || 0) * 100)),
          refundNotes,
        }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setMsg(json?.error || "Failed to record refund/investigation update.");
      } else {
        setMsg("Refund & duplicate-debit investigation recorded in audit log.");
        setRefundNotes("");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 space-y-4">
      <h2 className="flex items-center gap-2 text-lg font-bold text-[#102B52]">
        <RotateCcw className="h-5 w-5 text-[#D9A441]" />
        Duplicate-Debit Investigation &amp; Refund Recording
      </h2>

      {msg ? (
        <div className="rounded-xl border border-[#D9A441] bg-white px-4 py-2.5 text-sm text-[#102B52]">
          {msg}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-semibold text-[#102B52]">
          <input
            type="checkbox"
            disabled={!canManage}
            checked={duplicateFlag}
            onChange={(e) => setDuplicateFlag(e.target.checked)}
            className="h-5 w-5 rounded border-[#B3AA96] accent-[#102B52]"
          />
          <AlertTriangle className="h-4 w-4 text-amber-700" />
          <span>Flag as suspected duplicate debit for investigation</span>
        </label>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-bold text-[#102B52]">
              Refund Status
            </label>
            <select
              disabled={!canManage}
              value={refundStatus}
              onChange={(e) => setRefundStatus(e.target.value as RefundStatus)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52]"
            >
              <option value="none">none</option>
              <option value="requested">requested</option>
              <option value="approved">approved</option>
              <option value="processed">processed</option>
              <option value="rejected">rejected</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#102B52]">
              Refund Reference / UTR
            </label>
            <input
              type="text"
              disabled={!canManage}
              value={refundRef}
              onChange={(e) => setRefundRef(e.target.value)}
              placeholder="Bank refund reference"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#102B52]">
              Refund Amount (INR)
            </label>
            <input
              type="number"
              min={0}
              max={100000}
              disabled={!canManage}
              value={refundInr}
              onChange={(e) => setRefundInr(e.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#102B52]">
            Investigation Notes
          </label>
          <input
            type="text"
            disabled={!canManage}
            value={investigationNotes}
            onChange={(e) => setInvestigationNotes(e.target.value)}
            placeholder="Bank statement / duplicate-debit findings..."
            className="mt-1.5 min-h-11 w-full rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52]"
          />
        </div>

        {canManage && (
          <>
            <div>
              <label className="block text-xs font-bold text-[#102B52]">
                Mandatory Audit Reason (min 5 chars)
              </label>
              <input
                type="text"
                required
                minLength={5}
                value={refundNotes}
                onChange={(e) => setRefundNotes(e.target.value)}
                placeholder="Reason for refund or duplicate-debit status update..."
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[#DBD5C9] bg-white px-3 text-sm text-[#102B52]"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="sps-btn-primary min-h-11 rounded-xl bg-[#102B52] px-5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Recording…" : "Record Investigation / Refund"}
            </button>
          </>
        )}
      </form>
    </section>
  );
}
