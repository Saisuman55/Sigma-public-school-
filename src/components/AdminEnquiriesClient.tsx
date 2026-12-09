"use client";

import { useMemo, useState } from "react";
import { Download, MessageCircle, Phone, Search, Trash2 } from "lucide-react";
import { buildSafeCsv } from "@/lib/csv";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { AdmissionEnquiry, EnquiryStatus } from "@/lib/types";

const STATUS_OPTIONS: EnquiryStatus[] = [
  "NEW",
  "CONTACTED",
  "VISIT_SCHEDULED",
  "CONVERTED",
  "NOT_PROCEEDING",
];

export function AdminEnquiriesClient({
  initialEnquiries,
  initialTotalCount,
  initialError,
}: {
  initialEnquiries: AdmissionEnquiry[];
  initialTotalCount?: number;
  initialError?: string;
}) {
  const [enquiries, setEnquiries] = useState<AdmissionEnquiry[]>(initialEnquiries);
  const [statusFilter, setStatusFilter] = useState<"ALL" | EnquiryStatus>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState(initialError || "");

  const filtered = useMemo(() => {
    return enquiries.filter((item) => {
      const matchesStatus =
        statusFilter === "ALL" || item.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.parent_name.toLowerCase().includes(q) ||
        item.student_name.toLowerCase().includes(q) ||
        item.mobile.includes(q) ||
        item.reference_number.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [enquiries, statusFilter, searchQuery]);

  const utmBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of enquiries) {
      const src = item.utm_source || "Direct / Organic";
      counts.set(src, (counts.get(src) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, [enquiries]);

  const updateEnquiry = async (
    id: string,
    updates: Partial<Pick<AdmissionEnquiry, "status" | "follow_up_notes">>
  ) => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFeedback("Supabase not configured.");
      return;
    }
    setSavingId(id);
    setFeedback("");

    const { error } = await supabase
      .from("admission_enquiries")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id);

    setSavingId(null);
    if (error) {
      setFeedback(`Error updating enquiry: ${error.message}`);
      return;
    }

    setEnquiries((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...updates } : row))
    );
    setFeedback("Enquiry updated.");
  };

  const deleteEnquiry = async (item: AdmissionEnquiry) => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFeedback("Supabase not configured.");
      return;
    }
    setSavingId(item.id);
    setFeedback("");

    const { data, error } = await supabase
      .from("admission_enquiries")
      .delete()
      .eq("id", item.id)
      .select("id")
      .maybeSingle();

    setSavingId(null);
    setConfirmDeleteId(null);

    if (error || !data) {
      setFeedback(
        error
          ? `Error deleting enquiry: ${error.message}`
          : "Enquiry could not be deleted (missing permissions or already removed)."
      );
      return;
    }

    setEnquiries((prev) => prev.filter((row) => row.id !== item.id));
    setFeedback(`Deleted enquiry ${item.reference_number}.`);
  };

  const exportCsv = () => {
    const headers = [
      "Reference",
      "Date",
      "Parent Name",
      "Mobile",
      "Email",
      "Student Name",
      "Class",
      "Callback Method",
      "Callback Time",
      "Status",
      "Notes",
      "UTM Source",
      "UTM Campaign",
    ];

    const csvBody = buildSafeCsv(
      headers,
      filtered.map((e) => [
        e.reference_number,
        e.created_at,
        e.parent_name,
        e.mobile,
        e.email,
        e.student_name,
        e.interested_class,
        e.preferred_callback_method,
        e.preferred_callback_time,
        e.status,
        e.follow_up_notes,
        e.utm_source,
        e.utm_campaign,
      ])
    );

    const csv = `\uFEFF${csvBody}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sigma-admission-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#102B52]">
            Admission Enquiries Inbox
            {typeof initialTotalCount === "number" && (
              <span className="ml-2 text-sm font-semibold text-[#1D4F91]">
                ({initialTotalCount})
              </span>
            )}
          </h1>
          <p className="text-sm text-slate-600">
            Track parent enquiries, follow-up notes, and UTM sources.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#102B52] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1D4F91] sm:w-auto cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV ({filtered.length})</span>
        </button>
      </div>

      {/* UTM Source Breakdown */}
      <div className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-[#2B384A]">
          Enquiry Source Breakdown
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {utmBreakdown.length > 0 ? (
            utmBreakdown.map(([source, count]) => (
              <span
                key={source}
                className="rounded-lg border border-[#DDD7CA] bg-[#D4CCB9] px-3 py-1 text-xs font-medium text-[#102B52]"
              >
                {source}: <strong>{count}</strong>
              </span>
            ))
          ) : (
            <span className="text-xs text-[#2B384A]">No enquiries yet.</span>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search parent, student, mobile, or reference..."
            aria-label="Search enquiries"
            className="w-full min-h-[44px] rounded-xl border border-[#9E947E] bg-[#E4DDD0] pl-9 pr-3 text-sm"
          />
        </div>

        <select
          aria-label="Filter by enquiry status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "ALL" | EnquiryStatus)
          }
          className="min-h-[44px] rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 text-sm font-medium text-[#102B52]"
        >
          <option value="ALL">All Statuses</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {feedback && (
        <p className="text-xs font-semibold text-[#1D4F91]" role="status">
          {feedback}
        </p>
      )}

      {/* Enquiries List */}
      <div className="space-y-4">
        {filtered.length > 0 ? (
          filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-bold text-[#1D4F91]">
                    {item.reference_number}
                  </span>
                  <h2 className="mt-1 font-heading text-base font-bold text-[#102B52]">
                    {item.student_name} — {item.interested_class}
                  </h2>
                  <p className="text-xs text-[#2B384A]">
                    Parent: <strong>{item.parent_name}</strong>
                    {item.email ? ` • ${item.email}` : ""}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <a
                      href={`tel:${item.mobile.replace(/\D/g, "").length === 10 ? `+91${item.mobile.replace(/\D/g, "")}` : item.mobile}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#9E947E] bg-[#D4CCB9] px-3 py-1.5 text-xs font-bold text-[#102B52] hover:bg-[#C2CEE0]"
                    >
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{item.mobile}</span>
                    </a>
                    <a
                      href={`https://wa.me/${item.mobile.replace(/\D/g, "").length === 10 ? `91${item.mobile.replace(/\D/g, "")}` : item.mobile.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-600"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>

                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <select
                    aria-label={`Status for ${item.reference_number}`}
                    value={item.status}
                    disabled={savingId === item.id}
                    onChange={(e) =>
                      updateEnquiry(item.id, {
                        status: e.target.value as EnquiryStatus,
                      })
                    }
                    className="min-h-[44px] w-full rounded-lg border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base font-bold text-[#102B52] sm:w-auto sm:text-xs"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-1">
                <p>
                  Callback: {item.preferred_callback_method} (
                  {item.preferred_callback_time || "Anytime"})
                  {item.utm_source ? ` • Source: ${item.utm_source}` : ""}
                </p>
                {item.message && (
                  <p className="rounded-lg bg-[#D4CCB9] p-2.5 text-[#2B384A]">
                    &ldquo;{item.message}&rdquo;
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`notes-${item.id}`}
                  className="block text-xs font-semibold text-slate-600"
                >
                  Office Follow-Up Notes
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    id={`notes-${item.id}`}
                    type="text"
                    defaultValue={item.follow_up_notes}
                    onBlur={(e) => {
                      if (e.target.value !== item.follow_up_notes) {
                        updateEnquiry(item.id, {
                          follow_up_notes: e.target.value,
                        });
                      }
                    }}
                    placeholder="Add call/visit notes (auto-saves on blur)..."
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={savingId === item.id}
                        onClick={() => deleteEnquiry(item)}
                        className="rounded-lg bg-red-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-[#9E947E] px-2.5 py-1.5 text-xs font-semibold text-[#4A586E] hover:bg-[#D4CCB9]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={savingId === item.id}
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Delete enquiry ${item.reference_number}`}
                      className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-[#9E947E] bg-[#E4DDD0] p-10 text-center text-sm text-[#2B384A]">
            No admission enquiries match your current filter.
          </div>
        )}
      </div>
    </div>
  );
}
