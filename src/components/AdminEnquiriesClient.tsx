"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  MessageCircle,
  Phone,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { buildSafeCsv } from "@/lib/csv";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { AdmissionEnquiry, EnquiryStatus } from "@/lib/types";

export interface LinkedAdmissionDocumentSummary {
  id: string;
  document_type: string;
  original_file_name: string;
  copy_review_status: string;
  original_verification_status: string;
}

export interface LinkedAdmissionSummary {
  id: string;
  reference_no: string;
  student_name: string;
  applying_class: string;
  status: string;
  physical_verification_status?: string;
  admission_decision?: string;
  created_at: string;
  documents: LinkedAdmissionDocumentSummary[];
}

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
  currentPage = 1,
  pageSize = 25,
  initialError,
  linkedByEnquiryId = {},
}: {
  initialEnquiries: AdmissionEnquiry[];
  initialTotalCount?: number;
  currentPage?: number;
  pageSize?: number;
  initialError?: string;
  linkedByEnquiryId?: Record<string, LinkedAdmissionSummary[]>;
}) {
  const [enquiries, setEnquiries] = useState<AdmissionEnquiry[]>(initialEnquiries);

  useEffect(() => {
    setEnquiries(initialEnquiries);
  }, [initialEnquiries]);

  const totalCount = initialTotalCount ?? enquiries.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const [statusFilter, setStatusFilter] = useState<"ALL" | EnquiryStatus>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [detailEnquiry, setDetailEnquiry] = useState<AdmissionEnquiry | null>(null);
  const [docDownloadBusyId, setDocDownloadBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState(initialError || "");

  const openDocument = async (docId: string) => {
    setDocDownloadBusyId(docId);
    try {
      const res = await fetch(
        `/api/admin/admissions/documents/${encodeURIComponent(docId)}/download`,
        { cache: "no-store", credentials: "same-origin" }
      );
      const data = (await res.json().catch(() => null)) as {
        signedUrl?: string;
        error?: string;
      } | null;
      if (res.ok && data?.signedUrl) {
        window.open(data.signedUrl, "_blank", "noopener,noreferrer");
      } else {
        setFeedback(data?.error || "Unable to open document.");
      }
    } finally {
      setDocDownloadBusyId(null);
    }
  };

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

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<EnquiryStatus>("CONTACTED");
  const [bulkNote, setBulkNote] = useState("");
  const [bulkNoteMode, setBulkNoteMode] = useState<"append" | "replace">("append");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkAction, setBulkAction] = useState<"status" | "note" | "delete" | null>(null);
  const [bulkSuccess, setBulkSuccess] = useState<"status" | "note" | "delete" | null>(null);
  const [bulkNoteShake, setBulkNoteShake] = useState(false);
  const [exported, setExported] = useState(false);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [feedbackError, setFeedbackError] = useState(false);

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
    setSelectedIds((prev) => prev.filter((id) => id !== item.id));
    setFeedbackError(false);
    setFeedback(`Deleted enquiry ${item.reference_number}.`);
  };

  const filteredIds = filtered.map((e) => e.id);
  const allFilteredSelected =
    filteredIds.length > 0 && filteredIds.every((id) => selectedIds.includes(id));

  const toggleSelectAllFiltered = () => {
    setConfirmBulkDelete(false);
    if (allFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const toggleSelectOne = (id: string) => {
    setConfirmBulkDelete(false);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const applyBulkStatus = async () => {
    if (selectedIds.length === 0 || bulkBusy) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFeedbackError(true);
      setFeedback("Supabase not configured.");
      return;
    }

    setBulkBusy(true);
    setBulkAction("status");
    setFeedback("");
    setFeedbackError(false);

    const { data, error } = await supabase
      .from("admission_enquiries")
      .update({ status: bulkStatus })
      .in("id", selectedIds)
      .select("id");

    setBulkBusy(false);
    setBulkAction(null);

    if (error || !data || data.length === 0) {
      setFeedbackError(true);
      setFeedback(
        error
          ? `Bulk status update failed: ${error.message}`
          : "No enquiries were updated (missing permissions or records not found)."
      );
      return;
    }

    const updatedSet = new Set(data.map((row) => row.id));
    setEnquiries((prev) =>
      prev.map((row) =>
        updatedSet.has(row.id) ? { ...row, status: bulkStatus } : row
      )
    );
    setSelectedIds((prev) => prev.filter((id) => !updatedSet.has(id)));
    setFeedbackError(false);
    setFeedback(`Updated status to ${bulkStatus} for ${updatedSet.size} enquiry(s).`);
    setBulkSuccess("status");
    setTimeout(() => setBulkSuccess(null), 1600);
  };

  const applyBulkNotes = async () => {
    const trimmed = bulkNote.trim();
    if (selectedIds.length === 0 || bulkBusy) return;
    if (!trimmed) {
      setFeedbackError(true);
      setFeedback("Enter a follow-up note before applying bulk update.");
      setBulkNoteShake(true);
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFeedbackError(true);
      setFeedback("Supabase not configured.");
      return;
    }

    setBulkBusy(true);
    setBulkAction("note");
    setFeedback("");
    setFeedbackError(false);

    if (bulkNoteMode === "replace") {
      const { data, error } = await supabase
        .from("admission_enquiries")
        .update({ follow_up_notes: trimmed })
        .in("id", selectedIds)
        .select("id");

      setBulkBusy(false);
      setBulkAction(null);

      if (error || !data || data.length === 0) {
        setFeedbackError(true);
        setFeedback(
          error
            ? `Bulk note update failed: ${error.message}`
            : "No enquiries were updated (missing permissions or records not found)."
        );
        return;
      }

      const updatedSet = new Set(data.map((row) => row.id));
      setEnquiries((prev) =>
        prev.map((row) =>
          updatedSet.has(row.id) ? { ...row, follow_up_notes: trimmed } : row
        )
      );
      setSelectedIds((prev) => prev.filter((id) => !updatedSet.has(id)));
      setBulkNote("");
      setFeedbackError(false);
      setFeedback(`Replaced follow-up notes for ${updatedSet.size} enquiry(s).`);
      setBulkSuccess("note");
      setTimeout(() => setBulkSuccess(null), 1600);
      return;
    }

    const targets = enquiries.filter((row) => selectedIds.includes(row.id));
    const results = await Promise.all(
      targets.map(async (item) => {
        const nextNote = item.follow_up_notes?.trim()
          ? `${item.follow_up_notes.trim()}\n${trimmed}`
          : trimmed;
        const { data, error } = await supabase
          .from("admission_enquiries")
          .update({ follow_up_notes: nextNote })
          .eq("id", item.id)
          .select("id")
          .maybeSingle();
        return { id: item.id, nextNote, ok: !error && Boolean(data) };
      })
    );

    setBulkBusy(false);
    setBulkAction(null);
    const succeeded = results.filter((r) => r.ok);
    if (succeeded.length === 0) {
      setFeedbackError(true);
      setFeedback("Failed to append follow-up notes (check permissions).");
      return;
    }

    const noteMap = new Map(succeeded.map((r) => [r.id, r.nextNote]));
    setEnquiries((prev) =>
      prev.map((row) =>
        noteMap.has(row.id)
          ? { ...row, follow_up_notes: noteMap.get(row.id) ?? row.follow_up_notes }
          : row
      )
    );
    setSelectedIds((prev) => prev.filter((id) => !noteMap.has(id)));
    setBulkNote("");
    setFeedbackError(succeeded.length < targets.length);
    setFeedback(
      succeeded.length < targets.length
        ? `Appended note to ${succeeded.length} of ${targets.length} selected enquiries.`
        : `Appended follow-up note to ${succeeded.length} enquiry(s).`
    );
    setBulkSuccess("note");
    setTimeout(() => setBulkSuccess(null), 1600);
  };

  const applyBulkDelete = async () => {
    if (selectedIds.length === 0 || bulkBusy) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFeedbackError(true);
      setFeedback("Supabase not configured.");
      return;
    }

    setBulkBusy(true);
    setBulkAction("delete");
    setFeedback("");
    setFeedbackError(false);

    const { data, error } = await supabase
      .from("admission_enquiries")
      .delete()
      .in("id", selectedIds)
      .select("id");

    setBulkBusy(false);
    setBulkAction(null);
    setConfirmBulkDelete(false);

    if (error || !data || data.length === 0) {
      setFeedbackError(true);
      setFeedback(
        error
          ? `Bulk delete failed: ${error.message}`
          : "No enquiries were deleted (missing permissions or already removed)."
      );
      return;
    }

    const deletedSet = new Set(data.map((row) => row.id));
    setEnquiries((prev) => prev.filter((row) => !deletedSet.has(row.id)));
    setSelectedIds((prev) => prev.filter((id) => !deletedSet.has(id)));
    setFeedbackError(false);
    setFeedback(`Deleted ${deletedSet.size} selected enquiry(s).`);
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
    setExported(true);
    setTimeout(() => setExported(false), 1600);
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
          className="sps-btn-primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#102B52] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1D4F91] sm:w-auto cursor-pointer"
        >
          {exported ? (
            <CheckCircle2 className="h-4 w-4 animate-success-pop text-emerald-300" aria-hidden="true" />
          ) : (
            <Download className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{exported ? "Exported CSV" : `Export CSV (${filtered.length})`}</span>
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search parent, student, mobile, or reference..."
            aria-label="Search enquiries"
            className="w-full min-h-11 rounded-xl border border-[#9E947E] bg-[#E4DDD0] pl-9 pr-3 text-base sm:text-sm"
          />
        </div>

        <select
          aria-label="Filter by enquiry status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "ALL" | EnquiryStatus)
          }
          className="min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 text-base font-medium text-[#102B52] sm:w-auto sm:text-sm"
        >
          <option value="ALL">All Statuses</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Bulk Selection & Modification */}
      {filtered.length > 0 && (
        <div className="rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex min-h-11 items-center gap-2.5 text-xs font-bold text-[#102B52] cursor-pointer">
              <input
                type="checkbox"
                checked={allFilteredSelected}
                onChange={toggleSelectAllFiltered}
                className="h-5 w-5 rounded border-[#9E947E] text-[#102B52] focus:ring-[#102B52]"
              />
              <span>Select all visible ({filtered.length})</span>
            </label>

            {selectedIds.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#102B52] px-2.5 py-1 text-[11px] font-bold text-white">
                  {selectedIds.length} selected
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIds([]);
                    setConfirmBulkDelete(false);
                  }}
                  className="sps-btn inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-semibold text-[#1D4F91] underline hover:text-[#102B52] cursor-pointer"
                >
                  Clear selection
                </button>
              </div>
            )}
          </div>

          {selectedIds.length > 0 && (
            <div className="grid gap-3 border-t border-[#DDD7CA] pt-3 lg:grid-cols-12 lg:items-center">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center lg:col-span-4">
                <select
                  aria-label="Bulk status"
                  value={bulkStatus}
                  onChange={(e) => setBulkStatus(e.target.value as EnquiryStatus)}
                  disabled={bulkBusy}
                  className="min-h-11 w-full rounded-lg border border-[#9E947E] bg-[#E4DDD0] px-2.5 text-base font-semibold text-[#102B52] sm:flex-1 sm:text-xs"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={applyBulkStatus}
                  disabled={bulkBusy}
                  aria-busy={bulkBusy && bulkAction === "status"}
                  className="sps-btn-primary inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-[#102B52] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1D4F91] disabled:opacity-50 sm:w-auto cursor-pointer"
                >
                  {bulkBusy && bulkAction === "status" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : bulkSuccess === "status" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 animate-success-pop text-emerald-300" aria-hidden="true" />
                  ) : null}
                  <span>Apply Status</span>
                </button>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:col-span-5">
                <select
                  aria-label="Bulk note mode"
                  value={bulkNoteMode}
                  onChange={(e) => setBulkNoteMode(e.target.value as "append" | "replace")}
                  disabled={bulkBusy}
                  className="min-h-11 w-full rounded-lg border border-[#9E947E] bg-[#E4DDD0] px-2.5 text-base font-semibold text-[#102B52] sm:w-auto sm:text-xs"
                >
                  <option value="append">Append note</option>
                  <option value="replace">Replace note</option>
                </select>
                <input
                  type="text"
                  aria-label="Bulk follow-up note"
                  value={bulkNote}
                  onChange={(e) => setBulkNote(e.target.value)}
                  disabled={bulkBusy}
                  placeholder="Bulk follow-up note..."
                  className="min-h-11 w-full rounded-lg border border-[#9E947E] bg-[#E4DDD0] px-2.5 text-base text-[#1E2A3A] sm:min-w-[160px] sm:flex-1 sm:text-xs"
                />
                <button
                  type="button"
                  onClick={applyBulkNotes}
                  disabled={bulkBusy}
                  aria-busy={bulkBusy && bulkAction === "note"}
                  onAnimationEnd={() => setBulkNoteShake(false)}
                  className={`sps-btn inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-[#102B52] bg-white px-3 py-1.5 text-xs font-bold text-[#102B52] hover:bg-[#E4DDD0] disabled:opacity-50 sm:w-auto cursor-pointer ${
                    bulkNoteShake ? "animate-button-shake" : ""
                  }`}
                >
                  {bulkBusy && bulkAction === "note" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : bulkSuccess === "note" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 animate-success-pop text-emerald-700" aria-hidden="true" />
                  ) : null}
                  <span>Apply Note</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 lg:col-span-3">
                {confirmBulkDelete ? (
                  <>
                    <button
                      type="button"
                      onClick={applyBulkDelete}
                      disabled={bulkBusy}
                      aria-busy={bulkBusy && bulkAction === "delete"}
                      className="sps-btn inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-50 sm:flex-initial cursor-pointer"
                    >
                      {bulkBusy && bulkAction === "delete" && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      )}
                      <span>Confirm Delete ({selectedIds.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmBulkDelete(false)}
                      disabled={bulkBusy}
                      className="sps-btn min-h-11 rounded-lg border border-[#9E947E] px-3 py-1.5 text-xs font-semibold text-[#4A586E] hover:bg-[#E4DDD0] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmBulkDelete(true)}
                    disabled={bulkBusy}
                    className="sps-btn min-h-11 w-full rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50 sm:w-auto cursor-pointer"
                  >
                    Delete Selected ({selectedIds.length})
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {feedback && (
        <p
          className={`text-xs font-semibold ${
            feedbackError ? "text-red-700" : "text-[#1D4F91]"
          }`}
          role={feedbackError ? "alert" : "status"}
        >
          {feedback}
        </p>
      )}

      {/* Enquiries List */}
      <div className="space-y-4">
        {filtered.length > 0 ? (
          filtered.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border p-4 sm:p-5 shadow-xs space-y-4 transition-shadow ${
                selectedIds.includes(item.id)
                  ? "border-[#102B52] bg-[#FAF8F4] ring-2 ring-[#102B52]/20"
                  : "border-[#B3AA96] bg-[#FAF8F4] md:bg-[#E4DDD0]"
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-2.5 sm:gap-3">
                  <label className="inline-flex min-h-11 min-w-11 -ml-2 -mt-2 items-center justify-center rounded-lg cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(item.id)}
                      onChange={() => toggleSelectOne(item.id)}
                      aria-label={`Select enquiry ${item.reference_number} for ${item.student_name}`}
                      className="h-5 w-5 rounded border-[#9E947E] text-[#102B52] focus:ring-[#102B52] cursor-pointer"
                    />
                  </label>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#1D4F91]">
                        {item.reference_number}
                      </span>
                      {(linkedByEnquiryId[item.id]?.length ?? 0) > 0 && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                          Also Submitted Admission Form ({linkedByEnquiryId[item.id].length})
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1 font-heading text-base font-bold text-[#102B52] break-words">
                      <button
                        type="button"
                        onClick={() => setDetailEnquiry(item)}
                        className="text-left hover:text-[#1D4F91] hover:underline cursor-pointer"
                      >
                        {item.student_name} — {item.interested_class}
                      </button>
                    </h2>
                    <p className="text-xs text-[#2B384A] break-words">
                      Parent:{" "}
                      <button
                        type="button"
                        onClick={() => setDetailEnquiry(item)}
                        className="font-bold text-[#102B52] hover:text-[#1D4F91] hover:underline cursor-pointer"
                      >
                        {item.parent_name}
                      </button>
                      {item.email ? ` • ${item.email}` : ""}
                      {" • "}
                      <button
                        type="button"
                        onClick={() => setDetailEnquiry(item)}
                        className="font-semibold text-[#1D4F91] underline cursor-pointer"
                      >
                        View Full Details &amp; Docs
                      </button>
                    </p>
                    <div className="mt-2.5 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
                      <a
                        href={`tel:${item.mobile.replace(/\D/g, "").length === 10 ? `+91${item.mobile.replace(/\D/g, "")}` : item.mobile}`}
                        className="sps-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-[#9E947E] bg-[#D4CCB9] px-3.5 py-2 text-xs font-bold text-[#102B52] hover:bg-[#C2CEE0] sm:justify-start"
                      >
                        <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{item.mobile}</span>
                      </a>
                      <a
                        href={`https://wa.me/${item.mobile.replace(/\D/g, "").length === 10 ? `91${item.mobile.replace(/\D/g, "")}` : item.mobile.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sps-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-600 sm:justify-start"
                      >
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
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
                <div className="mt-1.5 flex flex-col gap-2 sm:flex-row sm:items-center">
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
                    className="min-h-11 w-full min-w-0 flex-1 rounded-lg border border-[#9E947E] bg-white px-3 py-2 text-base text-[#1E2A3A] sm:text-xs"
                  />
                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={savingId === item.id}
                        aria-busy={savingId === item.id}
                        onClick={() => deleteEnquiry(item)}
                        className="sps-btn inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 sm:flex-initial cursor-pointer"
                      >
                        {savingId === item.id && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        )}
                        <span>Confirm Delete</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="sps-btn min-h-11 rounded-lg border border-[#9E947E] px-3 py-2 text-xs font-semibold text-[#4A586E] hover:bg-[#D4CCB9] cursor-pointer"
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
                      className="sps-btn-icon inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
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

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B3AA96] bg-[#FAF8F4] px-4 py-3 text-xs">
          <span className="font-semibold text-[#4A586E]">
            Page {currentPage} of {totalPages} ({totalCount} total enquiries)
          </span>
          <div className="flex items-center gap-2">
            {currentPage > 1 ? (
              <Link
                href={`/admin/enquiries?page=${currentPage - 1}`}
                className="sps-btn inline-flex min-h-11 items-center rounded-lg border border-[#9E947E] bg-white px-3.5 font-bold text-[#102B52] hover:bg-[#EFECE4]"
              >
                ← Previous
              </Link>
            ) : (
              <span className="inline-flex min-h-11 items-center rounded-lg border border-[#DBD5C9] bg-[#EFECE4] px-3.5 font-semibold text-[#94A3B8]">
                ← Previous
              </span>
            )}
            {currentPage < totalPages ? (
              <Link
                href={`/admin/enquiries?page=${currentPage + 1}`}
                className="sps-btn inline-flex min-h-11 items-center rounded-lg bg-[#102B52] px-3.5 font-bold text-white hover:bg-[#1D4F91]"
              >
                Next →
              </Link>
            ) : (
              <span className="inline-flex min-h-11 items-center rounded-lg border border-[#DBD5C9] bg-[#EFECE4] px-3.5 font-semibold text-[#94A3B8]">
                Next →
              </span>
            )}
          </div>
        </div>
      )}

      {/* Parent / Student Full Details & Linked Documents Modal */}
      {detailEnquiry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Details for ${detailEnquiry.student_name}`}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[#DBD5C9] pb-3">
              <div>
                <p className="font-mono text-xs font-bold text-[#1D4F91]">
                  {detailEnquiry.reference_number}
                </p>
                <h2 className="font-heading text-xl font-bold text-[#102B52]">
                  {detailEnquiry.student_name} — {detailEnquiry.interested_class}
                </h2>
                <p className="text-xs text-[#4A586E]">
                  Parent / Guardian: <strong>{detailEnquiry.parent_name}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailEnquiry(null)}
                aria-label="Close details"
                className="sps-btn-icon rounded-lg border border-[#B3AA96] bg-white p-2 text-[#102B52] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 rounded-xl border border-[#DBD5C9] bg-white p-4 text-xs sm:grid-cols-2">
              <div>
                <strong>Primary Mobile:</strong> {detailEnquiry.mobile}
              </div>
              <div>
                <strong>Email:</strong> {detailEnquiry.email || "—"}
              </div>
              <div>
                <strong>Callback Preference:</strong> {detailEnquiry.preferred_callback_method} (
                {detailEnquiry.preferred_callback_time || "Anytime"})
              </div>
              <div>
                <strong>Enquiry Status:</strong> {detailEnquiry.status}
              </div>
              <div>
                <strong>Submitted:</strong>{" "}
                {new Date(detailEnquiry.created_at).toLocaleString("en-IN")}
              </div>
              <div>
                <strong>Source:</strong> {detailEnquiry.utm_source || "Direct / Organic"}
              </div>
              {detailEnquiry.message && (
                <div className="sm:col-span-2 rounded-lg bg-[#EFECE4] p-2.5">
                  <strong>Parent Message:</strong> {detailEnquiry.message}
                </div>
              )}
              {detailEnquiry.follow_up_notes && (
                <div className="sm:col-span-2">
                  <strong>Office Follow-up Notes:</strong> {detailEnquiry.follow_up_notes}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h3 className="font-heading text-sm font-bold text-[#102B52]">
                Linked Admission Form Applications &amp; Uploaded Documents
              </h3>
              {(linkedByEnquiryId[detailEnquiry.id]?.length ?? 0) === 0 ? (
                <p className="rounded-xl border border-dashed border-[#B3AA96] bg-[#EFECE4] p-4 text-xs text-[#4A586E]">
                  Enquiry Only — This parent has not submitted an online admission form yet.
                </p>
              ) : (
                linkedByEnquiryId[detailEnquiry.id].map((app) => (
                  <div
                    key={app.id}
                    className="rounded-xl border border-[#B3AA96] bg-white p-4 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-[#1D4F91]">
                          {app.reference_no}
                        </span>
                        <span className="ml-2 font-bold text-[#102B52]">
                          {app.student_name} ({app.applying_class})
                        </span>
                        <p className="text-[#4A586E]">
                          Status: {app.status} • Originals:{" "}
                          {app.physical_verification_status || "pending"} • Decision:{" "}
                          {app.admission_decision || "not_decided"}
                        </p>
                      </div>
                    </div>

                    {app.documents.length > 0 ? (
                      <div className="space-y-1.5 border-t border-[#DBD5C9] pt-2.5">
                        <p className="font-bold text-[#102B52]">Uploaded Documents:</p>
                        {app.documents.map((doc) => (
                          <div
                            key={doc.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FAF8F4] px-3 py-2 border border-[#DBD5C9]"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText className="h-3.5 w-3.5 shrink-0 text-[#1D4F91]" />
                              <span className="font-semibold text-[#102B52]">
                                {doc.document_type}
                              </span>
                              <span className="truncate text-[#4A586E]">
                                ({doc.original_file_name})
                              </span>
                            </div>
                            <button
                              type="button"
                              disabled={docDownloadBusyId === doc.id}
                              onClick={() => void openDocument(doc.id)}
                              className="sps-btn inline-flex items-center gap-1 rounded-md border border-[#102B52] bg-white px-2.5 py-1 text-[11px] font-bold text-[#102B52] hover:bg-[#EFECE4] cursor-pointer"
                            >
                              {docDownloadBusyId === doc.id ? "Opening…" : "View / Download"}
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[#64748B]">No documents uploaded on this application.</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
