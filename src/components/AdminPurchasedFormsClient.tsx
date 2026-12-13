"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, KeyRound, Mail, Receipt, RefreshCw, Search } from "lucide-react";
import { buildSafeCsv } from "@/lib/csv";

export type DraftQueueSource = "email_otp" | "legacy";

export interface AdminFormPurchaseRow {
  id: string;
  source: DraftQueueSource;
  parent_email: string;
  academic_session: string;
  applying_class: string;
  draftStatus: string;
  lastUpdated: string;
  admission_application_id: string | null;
  created_at: string;
  payment_order_id: string | null;
  payment_reference: string;
  payment_status: string;
  amount_paise: number;
  payment_environment: string;
  emailStatus: string;
  formAccessStatus: string;
}

type PurchaseFilterTab = "all" | "incomplete" | "submitted" | "pending";

function isIncompleteRow(r: AdminFormPurchaseRow): boolean {
  if (r.admission_application_id || r.draftStatus === "submitted") return false;
  if (r.source === "email_otp") return true;
  return r.payment_status === "paid";
}

function isSubmittedRow(r: AdminFormPurchaseRow): boolean {
  if (r.source === "email_otp") {
    return Boolean(r.admission_application_id) || r.draftStatus === "submitted";
  }
  return r.payment_status === "paid" && (Boolean(r.admission_application_id) || r.draftStatus === "submitted");
}

function isLegacyPendingRow(r: AdminFormPurchaseRow): boolean {
  return (
    r.source === "legacy" &&
    (r.payment_status === "created" ||
      r.payment_status === "pending" ||
      r.payment_status === "under_review" ||
      r.payment_status === "manual_verification_required")
  );
}

function formatSourceLabel(source: DraftQueueSource): string {
  return source === "email_otp" ? "Email OTP Session" : "Legacy";
}

function formatLastUpdated(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminPurchasedFormsClient({
  rows,
  canTriggerEmail,
}: {
  rows: AdminFormPurchaseRow[];
  canTriggerEmail: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<PurchaseFilterTab>("incomplete");
  const [search, setSearch] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const counts = useMemo(
    () => ({
      all: rows.length,
      incomplete: rows.filter(isIncompleteRow).length,
      submitted: rows.filter(isSubmittedRow).length,
      pending: rows.filter(isLegacyPendingRow).length,
    }),
    [rows]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (tab === "incomplete" && !isIncompleteRow(r)) return false;
      if (tab === "submitted" && !isSubmittedRow(r)) return false;
      if (tab === "pending" && !isLegacyPendingRow(r)) return false;
      if (q) {
        const hay = `${r.parent_email} ${r.payment_reference} ${r.applying_class} ${r.academic_session} ${r.draftStatus} ${formatSourceLabel(r.source)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, tab, search]);

  const exportFollowUpCsv = () => {
    const headers = [
      "Parent Email",
      "Academic Session",
      "Class",
      "Source",
      "Draft Status",
      "Submitted",
      "Last Updated",
      "Legacy Payment Reference",
    ];
    const csv = buildSafeCsv(
      headers,
      filtered.map((r) => [
        r.parent_email,
        r.academic_session,
        r.applying_class,
        formatSourceLabel(r.source),
        r.draftStatus,
        r.admission_application_id || r.draftStatus === "submitted" ? "Yes" : "No",
        r.lastUpdated,
        r.payment_reference || "-",
      ])
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sigma-incomplete-drafts-${tab}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const triggerEmailAction = async (
    paymentOrderId: string,
    mode: "RESEND_CONFIRMATION" | "SEND_RECOVERY_LINK"
  ) => {
    setBusyKey(`${paymentOrderId}:${mode}`);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/admissions/purchases/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentOrderId, mode }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setFeedback({ type: "err", text: json?.error || "Action failed." });
      } else {
        setFeedback({
          type: "ok",
          text:
            mode === "RESEND_CONFIRMATION"
              ? "Confirmation email queued/delivered."
              : "Recovery email sent to registered parent email.",
        });
        router.refresh();
      }
    } catch {
      setFeedback({ type: "err", text: "Network error triggering email." });
    } finally {
      setBusyKey(null);
    }
  };

  const renderRowActions = (r: AdminFormPurchaseRow, fullWidthMobile = false) => {
    const canLegacyEmail =
      canTriggerEmail &&
      r.source === "legacy" &&
      Boolean(r.payment_order_id) &&
      r.payment_status === "paid" &&
      Boolean(r.parent_email);

    if (!r.admission_application_id && !canLegacyEmail) {
      return null;
    }

    return (
      <div
        className={`flex flex-wrap gap-2 ${
          fullWidthMobile ? "pt-1" : "justify-end"
        }`}
      >
        {r.admission_application_id ? (
          <Link
            href={`/admin/admissions/${r.admission_application_id}`}
            className="sps-btn inline-flex min-h-11 items-center rounded-lg bg-[#102B52] px-3 text-xs font-semibold text-white"
          >
            Application
          </Link>
        ) : null}
        {canLegacyEmail && r.payment_order_id ? (
          <>
            <button
              type="button"
              disabled={busyKey === `${r.payment_order_id}:RESEND_CONFIRMATION`}
              onClick={() =>
                void triggerEmailAction(
                  r.payment_order_id!,
                  "RESEND_CONFIRMATION"
                )
              }
              className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#DBD5C9] bg-white px-3 text-xs font-semibold text-[#102B52] hover:bg-[#EFECE4]"
              title="Resend Payment Confirmation Email"
            >
              {busyKey === `${r.payment_order_id}:RESEND_CONFIRMATION` ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Mail className="h-3.5 w-3.5 text-[#1D4F91]" />
              )}
              <span>Resend Email</span>
            </button>
            {!r.admission_application_id ? (
              <button
                type="button"
                disabled={busyKey === `${r.payment_order_id}:SEND_RECOVERY_LINK`}
                onClick={() =>
                  void triggerEmailAction(
                    r.payment_order_id!,
                    "SEND_RECOVERY_LINK"
                  )
                }
                className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#D9A441] bg-[#EFECE4] px-3 text-xs font-semibold text-[#102B52]"
                title="Send Secure Recovery Email"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Recovery</span>
              </button>
            ) : null}
          </>
        ) : null}
      </div>
    );
  };

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#102B52]">
            <Receipt className="h-6 w-6 shrink-0 text-[#D9A441]" />
            <span>Incomplete &amp; Legacy Admission Forms</span>
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Track incomplete Email-OTP drafts and legacy admission form sessions.
          </p>
        </div>

        <button
          type="button"
          onClick={exportFollowUpCsv}
          className="sps-btn-primary inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#102B52] px-4 text-xs font-bold text-white"
        >
          <Download className="h-4 w-4 text-[#D9A441]" />
          Export Follow-Up CSV ({filtered.length})
        </button>
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["incomplete", `Incomplete Drafts (${counts.incomplete})`],
              ["submitted", `Submitted (${counts.submitted})`],
              ["pending", `Legacy Pending (${counts.pending})`],
              ["all", `All Records (${counts.all})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`sps-btn min-h-11 rounded-xl px-3.5 text-xs font-bold border ${
                tab === key
                  ? "bg-[#102B52] text-white border-[#102B52]"
                  : "bg-[#FAF8F4] text-[#475569] border-[#DBD5C9] hover:text-[#102B52]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search email, class, status..."
            className="min-h-11 w-full rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] pl-9 pr-3 text-base sm:text-sm text-[#102B52]"
          />
        </div>
      </div>

      {feedback ? (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] px-4 py-8 text-center text-sm text-[#64748B]">
            No admission drafts or records match this filter.
          </div>
        ) : (
          filtered.map((r) => {
            const actions = renderRowActions(r, true);
            return (
              <div
                key={r.id}
                className="min-w-0 space-y-3 rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="break-all text-sm font-semibold text-[#102B52]">
                      {r.parent_email || "-"}
                    </div>
                    <div className="mt-1 text-xs text-[#475569]">
                      {r.academic_session} • {r.applying_class}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      r.source === "email_otp"
                        ? "bg-[#102B52]/10 text-[#102B52]"
                        : "bg-[#EFECE4] text-[#475569]"
                    }`}
                  >
                    {formatSourceLabel(r.source)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-[#DBD5C9] pt-2.5 text-xs">
                  <div>
                    <div className="text-[#64748B]">Draft Status</div>
                    <div className="mt-0.5 font-semibold text-[#102B52]">
                      {r.draftStatus}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#64748B]">Last Updated</div>
                    <div className="mt-0.5 font-medium text-[#102B52]">
                      {formatLastUpdated(r.lastUpdated)}
                    </div>
                  </div>
                </div>

                {actions ? (
                  <div className="border-t border-[#DBD5C9] pt-2.5">{actions}</div>
                ) : null}
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-[#DBD5C9] bg-[#FAF8F4]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#DBD5C9] bg-[#EFECE4] uppercase text-[#102B52]">
            <tr>
              <th className="px-4 py-3 font-bold">Parent Email</th>
              <th className="px-4 py-3 font-bold">Session / Class</th>
              <th className="px-4 py-3 font-bold">Source</th>
              <th className="px-4 py-3 font-bold">Draft Status</th>
              <th className="px-4 py-3 font-bold">Last Updated</th>
              <th className="px-4 py-3 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DBD5C9]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                  No admission drafts or records match this filter.
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} className="hover:bg-[#EFECE4]/50">
                  <td className="px-4 py-3 font-medium text-[#102B52]">
                    {r.parent_email || "-"}
                  </td>
                  <td className="px-4 py-3 text-[#475569]">
                    {r.academic_session} • {r.applying_class}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        r.source === "email_otp"
                          ? "bg-[#102B52]/10 text-[#102B52]"
                          : "bg-[#EFECE4] text-[#475569]"
                      }`}
                    >
                      {formatSourceLabel(r.source)}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#102B52]">
                    {r.draftStatus}
                  </td>
                  <td className="px-4 py-3 text-[#475569]">
                    {formatLastUpdated(r.lastUpdated)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {renderRowActions(r) ?? <span className="text-[#64748B]">-</span>}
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
