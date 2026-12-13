"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, KeyRound, Mail, Receipt, RefreshCw, Search } from "lucide-react";
import { buildSafeCsv } from "@/lib/csv";

export interface AdminFormPurchaseRow {
  id: string;
  payment_reference: string;
  parent_email: string;
  academic_session: string;
  applying_class: string;
  amount_paise: number;
  payment_environment: string;
  payment_status: string;
  verification_type: string;
  admission_application_id: string | null;
  created_at: string;
  emailStatus: string;
  formAccessStatus: string;
  draftStatus: string;
}

type PurchaseFilterTab = "all" | "incomplete" | "submitted" | "pending";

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
      incomplete: rows.filter(
        (r) => r.payment_status === "paid" && !r.admission_application_id
      ).length,
      submitted: rows.filter(
        (r) => r.payment_status === "paid" && Boolean(r.admission_application_id)
      ).length,
      pending: rows.filter(
        (r) =>
          r.payment_status === "created" ||
          r.payment_status === "pending" ||
          r.payment_status === "under_review" ||
          r.payment_status === "manual_verification_required"
      ).length,
    }),
    [rows]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (tab === "incomplete" && (r.payment_status !== "paid" || r.admission_application_id)) {
        return false;
      }
      if (tab === "submitted" && (r.payment_status !== "paid" || !r.admission_application_id)) {
        return false;
      }
      if (
        tab === "pending" &&
        r.payment_status !== "created" &&
        r.payment_status !== "pending" &&
        r.payment_status !== "under_review" &&
        r.payment_status !== "manual_verification_required"
      ) {
        return false;
      }
      if (q) {
        const hay = `${r.parent_email} ${r.payment_reference} ${r.applying_class} ${r.academic_session}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, tab, search]);

  const exportFollowUpCsv = () => {
    const headers = [
      "Parent Email",
      "Payment Reference",
      "Academic Session",
      "Class",
      "Amount (INR)",
      "Environment",
      "Payment Status",
      "Email Status",
      "Draft Status",
      "Submitted",
      "Purchased At",
    ];
    const csv = buildSafeCsv(
      headers,
      filtered.map((r) => [
        r.parent_email,
        r.payment_reference,
        r.academic_session,
        r.applying_class,
        String(Math.round(r.amount_paise / 100)),
        r.payment_environment,
        r.payment_status,
        r.emailStatus,
        r.draftStatus,
        r.admission_application_id ? "Yes" : "No",
        r.created_at,
      ])
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sigma-form-purchases-${tab}-${new Date().toISOString().slice(0, 10)}.csv`;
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#102B52]">
            <Receipt className="h-6 w-6 text-[#D9A441]" />
            Admission Form Purchases
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Track parents who paid ₹100 but have not yet completed their admission form, and trigger follow-up recovery emails.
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
              ["incomplete", `Paid — Incomplete Form (${counts.incomplete})`],
              ["submitted", `Paid — Submitted (${counts.submitted})`],
              ["pending", `Pending / Review (${counts.pending})`],
              ["all", `All Purchases (${counts.all})`],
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
            placeholder="Search email, ref, class..."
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

      <div className="overflow-x-auto rounded-xl border border-[#DBD5C9] bg-[#FAF8F4]">
        <table className="w-full min-w-[1040px] text-left text-xs">
          <thead className="border-b border-[#DBD5C9] bg-[#EFECE4] uppercase text-[#102B52]">
            <tr>
              <th className="px-4 py-3 font-bold">Parent Email</th>
              <th className="px-4 py-3 font-bold">Payment Ref / Date</th>
              <th className="px-4 py-3 font-bold">Session / Class</th>
              <th className="px-4 py-3 font-bold">Amount / Env</th>
              <th className="px-4 py-3 font-bold">Payment Status</th>
              <th className="px-4 py-3 font-bold">Email Status</th>
              <th className="px-4 py-3 font-bold">Access / Draft / Submission</th>
              <th className="px-4 py-3 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DBD5C9]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-[#64748B]">
                  No form purchases match this filter.
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} className="hover:bg-[#EFECE4]/50">
                  <td className="px-4 py-3 font-medium text-[#102B52]">
                    {r.parent_email || "-"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-mono font-semibold text-[#102B52]">
                      {r.payment_reference}
                    </div>
                    <div className="text-[#64748B]">
                      {new Date(r.created_at).toLocaleDateString("en-IN")}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {r.academic_session} • {r.applying_class}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-semibold">
                      ₹{(r.amount_paise / 100).toFixed(0)}
                    </span>{" "}
                    <span className="uppercase text-[#64748B]">
                      ({r.payment_environment})
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold">{r.payment_status}</td>
                  <td className="px-4 py-3 font-semibold text-[#1D4F91]">
                    {r.emailStatus}
                  </td>
                  <td className="px-4 py-3 space-y-0.5">
                    <div>Access: <strong>{r.formAccessStatus}</strong></div>
                    <div>Draft: <strong>{r.draftStatus}</strong></div>
                    <div>
                      Submitted:{" "}
                      <strong>{r.admission_application_id ? "Yes" : "No"}</strong>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <Link
                        href={`/admin/payments/transactions/${r.id}`}
                        className="sps-btn inline-flex min-h-9 items-center rounded-lg border border-[#DBD5C9] bg-white px-2.5 font-semibold text-[#102B52]"
                      >
                        Payment
                      </Link>
                      {r.admission_application_id ? (
                        <Link
                          href={`/admin/admissions/${r.admission_application_id}`}
                          className="sps-btn inline-flex min-h-9 items-center rounded-lg bg-[#102B52] px-2.5 font-semibold text-white"
                        >
                          Application
                        </Link>
                      ) : null}
                      {canTriggerEmail && r.payment_status === "paid" && r.parent_email ? (
                        <>
                          <button
                            type="button"
                            disabled={busyKey === `${r.id}:RESEND_CONFIRMATION`}
                            onClick={() =>
                              void triggerEmailAction(r.id, "RESEND_CONFIRMATION")
                            }
                            className="sps-btn inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#DBD5C9] bg-white px-2.5 font-semibold text-[#102B52] hover:bg-[#EFECE4]"
                            title="Resend Payment Confirmation Email"
                          >
                            {busyKey === `${r.id}:RESEND_CONFIRMATION` ? (
                              <RefreshCw className="h-3 w-3 animate-spin" />
                            ) : (
                              <Mail className="h-3 w-3 text-[#1D4F91]" />
                            )}
                            <span>Resend Email</span>
                          </button>
                          {!r.admission_application_id ? (
                            <button
                              type="button"
                              disabled={busyKey === `${r.id}:SEND_RECOVERY_LINK`}
                              onClick={() =>
                                void triggerEmailAction(r.id, "SEND_RECOVERY_LINK")
                              }
                              className="sps-btn inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#D9A441] bg-[#EFECE4] px-2.5 font-semibold text-[#102B52]"
                              title="Send Secure Recovery Email"
                            >
                              <KeyRound className="h-3 w-3" />
                              <span>Recovery</span>
                            </button>
                          ) : null}
                        </>
                      ) : null}
                    </div>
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
