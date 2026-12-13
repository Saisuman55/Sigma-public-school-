"use client";

import { useState } from "react";
import { CheckCircle2, Eye, EyeOff, Loader2, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { uploadSchoolMediaImage } from "@/lib/media-upload";
import type {
  GalleryCategory,
  GalleryItem,
  NoticeEvent,
  NoticeType,
} from "@/lib/types";

export function AdminNoticesClient({
  initialNotices,
  initialGallery,
}: {
  initialNotices: NoticeEvent[];
  initialGallery: GalleryItem[];
}) {
  const [notices, setNotices] = useState<NoticeEvent[]>(initialNotices);
  const [gallery, setGallery] = useState<GalleryItem[]>(initialGallery);
  const [feedback, setFeedback] = useState("");
  const [feedbackError, setFeedbackError] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // New Notice Form
  const [nTitle, setNTitle] = useState("");
  const [nSummary, setNSummary] = useState("");
  const [nType, setNType] = useState<NoticeType>("NOTICE");
  const [nUrgent, setNUrgent] = useState(false);
  const [nDate, setNDate] = useState("");
  const [nPdf, setNPdf] = useState("");

  // New Gallery Form
  const [gTitle, setGTitle] = useState("");
  const [gCategory, setGCategory] = useState<GalleryCategory>("CAMPUS");
  const [gStagedPath, setGStagedPath] = useState("");
  const [gCaption, setGCaption] = useState("");
  const [galleryActionId, setGalleryActionId] = useState<string | null>(null);
  const [noticeActionId, setNoticeActionId] = useState<string | null>(null);
  const [confirmDeleteNoticeId, setConfirmDeleteNoticeId] = useState<string | null>(null);
  const [editingNoticeId, setEditingNoticeId] = useState<string | null>(null);
  const [noticeSaving, setNoticeSaving] = useState(false);
  const [noticeSaved, setNoticeSaved] = useState(false);
  const [noticeShake, setNoticeShake] = useState(false);
  const [gallerySaving, setGallerySaving] = useState(false);
  const [gallerySaved, setGallerySaved] = useState(false);
  const [galleryShake, setGalleryShake] = useState(false);

  const startEditNotice = (item: NoticeEvent) => {
    setEditingNoticeId(item.id);
    setNTitle(item.title);
    setNSummary(item.summary);
    setNType(item.type);
    setNUrgent(item.is_urgent);
    setNDate(item.event_date ? item.event_date.slice(0, 10) : "");
    setNPdf(item.pdf_url || "");
    setFeedback("");
    setFeedbackError(false);
  };

  const cancelEditNotice = () => {
    setEditingNoticeId(null);
    setNTitle("");
    setNSummary("");
    setNType("NOTICE");
    setNUrgent(false);
    setNDate("");
    setNPdf("");
  };

  const createNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFeedbackError(true);
      setFeedback("Supabase is not configured.");
      setNoticeShake(true);
      return;
    }

    setNoticeSaving(true);
    if (editingNoticeId) {
      const { data, error } = await supabase
        .from("notices_events")
        .update({
          title: nTitle.trim(),
          summary: nSummary.trim(),
          type: nType,
          is_urgent: nUrgent,
          event_date: nDate || null,
          pdf_url: nPdf.trim(),
        })
        .eq("id", editingNoticeId)
        .select()
        .maybeSingle();

      setNoticeSaving(false);
      if (error || !data) {
        setFeedbackError(true);
        setFeedback(error ? `Error updating notice: ${error.message}` : "Notice could not be updated.");
        setNoticeShake(true);
        return;
      }

      setNotices((prev) =>
        prev.map((n) => (n.id === editingNoticeId ? (data as NoticeEvent) : n))
      );
      cancelEditNotice();
      setFeedbackError(false);
      setFeedback("Notice/Event updated.");
      setNoticeSaved(true);
      setTimeout(() => setNoticeSaved(false), 1600);
      return;
    }

    if (editingNoticeId) {
      const { data, error } = await supabase
        .from("notices_events")
        .update({
          title: nTitle.trim(),
          summary: nSummary.trim(),
          type: nType,
          is_urgent: nUrgent,
          event_date: nDate || null,
          pdf_url: nPdf.trim(),
        })
        .eq("id", editingNoticeId)
        .select()
        .maybeSingle();

      if (error || !data) {
        setFeedbackError(true);
        setFeedback(error ? `Error updating notice: ${error.message}` : "Notice could not be updated.");
        return;
      }

      setNotices((prev) =>
        prev.map((n) => (n.id === editingNoticeId ? (data as NoticeEvent) : n))
      );
      cancelEditNotice();
      setFeedbackError(false);
      setFeedback("Notice/Event updated.");
      return;
    }

    const { data, error } = await supabase
      .from("notices_events")
      .insert({
        title: nTitle.trim(),
        summary: nSummary.trim(),
        type: nType,
        is_urgent: nUrgent,
        event_date: nDate || null,
        pdf_url: nPdf.trim(),
        is_published: false,
      })
      .select()
      .single();

    setNoticeSaving(false);
    if (error) {
      setFeedbackError(true);
      setFeedback(`Error creating notice: ${error.message}`);
      setNoticeShake(true);
      return;
    }

    setNotices((prev) => [data as NoticeEvent, ...prev]);
    setNTitle("");
    setNSummary("");
    setNUrgent(false);
    setNDate("");
    setNPdf("");
    setFeedbackError(false);
    setFeedback("Notice/Event saved as draft. Click Publish when ready.");
    setNoticeSaved(true);
    setTimeout(() => setNoticeSaved(false), 1600);
  };

  const toggleNoticePublish = async (item: NoticeEvent) => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFeedbackError(true);
      setFeedback("Supabase client is unavailable.");
      return;
    }

    setNoticeActionId(item.id);
    setFeedback("");
    setFeedbackError(false);

    const nextPublished = !item.is_published;
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from("notices_events")
      .update({
        is_published: nextPublished,
        published_by: nextPublished ? (user?.id ?? null) : null,
        published_at: nextPublished ? new Date().toISOString() : null,
      })
      .eq("id", item.id)
      .select("id")
      .maybeSingle();

    setNoticeActionId(null);

    if (error || !data) {
      setFeedbackError(true);
      setFeedback(
        error
          ? `Failed to update notice status: ${error.message}`
          : "Notice could not be updated (missing permissions or record not found)."
      );
      return;
    }

    setNotices((prev) =>
      prev.map((n) =>
        n.id === item.id ? { ...n, is_published: nextPublished } : n
      )
    );
    setFeedbackError(false);
    setFeedback(
      nextPublished
        ? `"${item.title}" published.`
        : `"${item.title}" moved to draft.`
    );
  };

  const [selectedNoticeIds, setSelectedNoticeIds] = useState<string[]>([]);
  const [bulkNoticeBusy, setBulkNoticeBusy] = useState(false);
  const [bulkNoticeAction, setBulkNoticeAction] = useState<"publish" | "draft" | "delete" | null>(null);
  const [confirmBulkDeleteNotices, setConfirmBulkDeleteNotices] = useState(false);

  const deleteNotice = async (item: NoticeEvent) => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFeedbackError(true);
      setFeedback("Supabase client is unavailable.");
      return;
    }

    setNoticeActionId(item.id);
    setFeedback("");
    setFeedbackError(false);

    const { data, error } = await supabase
      .from("notices_events")
      .delete()
      .eq("id", item.id)
      .select("id")
      .maybeSingle();

    setNoticeActionId(null);
    setConfirmDeleteNoticeId(null);

    if (error || !data) {
      setFeedbackError(true);
      setFeedback(
        error
          ? `Failed to delete notice: ${error.message}`
          : "Notice could not be deleted (missing permissions or record not found)."
      );
      return;
    }

    setNotices((prev) => prev.filter((n) => n.id !== item.id));
    setSelectedNoticeIds((prev) => prev.filter((id) => id !== item.id));
    setFeedbackError(false);
    setFeedback(`"${item.title}" deleted.`);
  };

  const allNoticesSelected =
    notices.length > 0 && notices.every((n) => selectedNoticeIds.includes(n.id));

  const toggleSelectAllNotices = () => {
    setConfirmBulkDeleteNotices(false);
    if (allNoticesSelected) {
      setSelectedNoticeIds([]);
    } else {
      setSelectedNoticeIds(notices.map((n) => n.id));
    }
  };

  const toggleSelectNotice = (id: string) => {
    setConfirmBulkDeleteNotices(false);
    setSelectedNoticeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const applyBulkNoticePublish = async (publish: boolean) => {
    if (selectedNoticeIds.length === 0 || bulkNoticeBusy) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFeedbackError(true);
      setFeedback("Supabase client is unavailable.");
      return;
    }

    setBulkNoticeBusy(true);
    setBulkNoticeAction(publish ? "publish" : "draft");
    setFeedback("");
    setFeedbackError(false);

    const { data, error } = await supabase
      .from("notices_events")
      .update({ is_published: publish })
      .in("id", selectedNoticeIds)
      .select("id");

    setBulkNoticeBusy(false);
    setBulkNoticeAction(null);

    if (error || !data || data.length === 0) {
      setFeedbackError(true);
      setFeedback(
        error
          ? `Bulk notice update failed: ${error.message}`
          : "No notices were updated (missing permissions or records not found)."
      );
      return;
    }

    const updatedSet = new Set(data.map((row) => row.id));
    setNotices((prev) =>
      prev.map((n) =>
        updatedSet.has(n.id) ? { ...n, is_published: publish } : n
      )
    );
    setSelectedNoticeIds((prev) => prev.filter((id) => !updatedSet.has(id)));
    setFeedbackError(false);
    setFeedback(
      publish
        ? `Published ${updatedSet.size} selected notice(s).`
        : `Moved ${updatedSet.size} selected notice(s) to draft.`
    );
  };

  const applyBulkNoticeDelete = async () => {
    if (selectedNoticeIds.length === 0 || bulkNoticeBusy) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFeedbackError(true);
      setFeedback("Supabase client is unavailable.");
      return;
    }

    setBulkNoticeBusy(true);
    setBulkNoticeAction("delete");
    setFeedback("");
    setFeedbackError(false);

    const { data, error } = await supabase
      .from("notices_events")
      .delete()
      .in("id", selectedNoticeIds)
      .select("id");

    setBulkNoticeBusy(false);
    setBulkNoticeAction(null);
    setConfirmBulkDeleteNotices(false);

    if (error || !data || data.length === 0) {
      setFeedbackError(true);
      setFeedback(
        error
          ? `Bulk notice delete failed: ${error.message}`
          : "No notices were deleted (missing permissions or records not found)."
      );
      return;
    }

    const deletedSet = new Set(data.map((row) => row.id));
    setNotices((prev) => prev.filter((n) => !deletedSet.has(n.id)));
    setSelectedNoticeIds((prev) => prev.filter((id) => !deletedSet.has(id)));
    setFeedbackError(false);
    setFeedback(`Deleted ${deletedSet.size} selected notice(s).`);
  };

  const handleGalleryImageUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingImage(true);
    setFeedback("");
    setFeedbackError(false);

    const { stagedPath, error } = await uploadSchoolMediaImage(file, "gallery");
    setUploadingImage(false);

    if (error || !stagedPath) {
      setFeedbackError(true);
      setFeedback(error ?? "Image upload failed.");
      return;
    }

    setGStagedPath(stagedPath);
    setFeedbackError(false);
    setFeedback(
      "Image staged privately in private-staging. Save draft, then verify parental consent to publish."
    );
  };

  const createGalleryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setGallerySaving(true);
    setFeedback("");
    setFeedbackError(false);

    const res = await fetch("/api/admin/gallery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: gTitle.trim(),
        category: gCategory,
        stagedPath: gStagedPath.trim(),
        caption: gCaption.trim(),
      }),
    });

    const data = (await res.json()) as { item?: GalleryItem; error?: string };
    setGallerySaving(false);
    if (!res.ok || !data.item) {
      setFeedbackError(true);
      setFeedback(data.error ?? "Error adding gallery draft.");
      setGalleryShake(true);
      return;
    }

    setGallery((prev) => [data.item as GalleryItem, ...prev]);
    setGTitle("");
    setGStagedPath("");
    setGCaption("");
    setFeedbackError(false);
    setFeedback(
      "Gallery photo saved as private draft (PENDING parental consent & senior admin approval)."
    );
    setGallerySaved(true);
    setTimeout(() => setGallerySaved(false), 1600);
  };

  const approveAndPublishGalleryItem = async (item: GalleryItem) => {
    const consentReference = window.prompt(
      "Enter Parental Consent Reference / Form ID (e.g. SPS-CONSENT-2026-041):",
      item.consent_reference || ""
    );
    if (!consentReference || !consentReference.trim()) return;

    const defaultDate =
      item.consent_date || new Date().toISOString().slice(0, 10);
    const consentDate = window.prompt(
      "Enter Consent Date (YYYY-MM-DD):",
      defaultDate
    );
    if (!consentDate || !consentDate.trim()) return;

    setGalleryActionId(item.id);
    setFeedback("");
    setFeedbackError(false);

    const res = await fetch("/api/admin/gallery", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "APPROVE_AND_PUBLISH",
        id: item.id,
        consentReference: consentReference.trim(),
        consentDate: consentDate.trim(),
      }),
    });

    setGalleryActionId(null);
    const data = (await res.json()) as { item?: GalleryItem; error?: string };
    if (!res.ok || !data.item) {
      setFeedbackError(true);
      setFeedback(data.error ?? "Failed to approve and publish.");
      return;
    }

    setGallery((prev) =>
      prev.map((g) => (g.id === item.id ? (data.item as GalleryItem) : g))
    );
    setFeedbackError(false);
    setFeedback("Consent verified and photograph published to school-media.");
  };

  const withdrawGalleryConsent = async (item: GalleryItem) => {
    if (
      !window.confirm(
        "Withdraw consent for this photograph? This immediately removes the public image from school-media and hides it from the website."
      )
    ) {
      return;
    }

    setGalleryActionId(item.id);
    setFeedback("");
    setFeedbackError(false);

    const res = await fetch("/api/admin/gallery", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "WITHDRAW_CONSENT",
        id: item.id,
      }),
    });

    setGalleryActionId(null);
    const data = (await res.json()) as { item?: GalleryItem; error?: string };
    if (!res.ok || !data.item) {
      setFeedbackError(true);
      setFeedback(data.error ?? "Failed to withdraw consent.");
      return;
    }

    setGallery((prev) =>
      prev.map((g) => (g.id === item.id ? (data.item as GalleryItem) : g))
    );
    setFeedbackError(false);
    setFeedback(
      "Parental consent withdrawn and public storage object removed."
    );
  };

  const deleteGalleryItem = async (id: string) => {
    if (!window.confirm("Permanently remove this photograph and its storage file?"))
      return;
    setGalleryActionId(id);
    setFeedback("");
    setFeedbackError(false);

    const res = await fetch(
      `/api/admin/gallery?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    setGalleryActionId(null);
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setFeedbackError(true);
      setFeedback(data.error ?? "Failed to delete gallery item.");
      return;
    }
    setGallery((prev) => prev.filter((g) => g.id !== id));
    setFeedbackError(false);
    setFeedback("Gallery record and storage object deleted.");
  };

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#102B52]">
          Notices, Events &amp; Campus Gallery
        </h1>
        <p className="text-sm text-[#4A586E]">
          Publish school circulars, upcoming events, and consented campus
          photographs.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedbackError
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-[#B3AA96] bg-[#E4DDD0] text-[#1D4F91]"
          }`}
        >
          {feedback}
        </div>
      )}

      {/* Notices & Events Section */}
      <section className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={createNotice}
          className="lg:col-span-5 rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-6 space-y-4 h-fit"
        >
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            {editingNoticeId ? "Edit Notice / Event" : "Add Notice / Event"}
          </h2>
          <div>
            <label htmlFor="n-title" className="block text-xs font-bold text-[#4A586E]">
              Title *
            </label>
            <input
              id="n-title"
              required
              value={nTitle}
              onChange={(e) => setNTitle(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
            />
          </div>
          <div>
            <label htmlFor="n-summary" className="block text-xs font-bold text-[#4A586E]">
              Summary *
            </label>
            <textarea
              id="n-summary"
              required
              rows={3}
              value={nSummary}
              onChange={(e) => setNSummary(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label htmlFor="n-type" className="block text-xs font-bold text-[#4A586E]">
                Type
              </label>
              <select
                id="n-type"
                value={nType}
                onChange={(e) => setNType(e.target.value as NoticeType)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
              >
                <option value="NOTICE">NOTICE</option>
                <option value="EVENT">EVENT</option>
              </select>
            </div>
            <div>
              <label htmlFor="n-date" className="block text-xs font-bold text-[#4A586E]">
                Event Date
              </label>
              <input
                id="n-date"
                type="date"
                value={nDate}
                onChange={(e) => setNDate(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="n-pdf" className="block text-xs font-bold text-[#4A586E]">
              Circular PDF URL (Optional)
            </label>
            <input
              id="n-pdf"
              type="url"
              value={nPdf}
              onChange={(e) => setNPdf(e.target.value)}
              placeholder="https://..."
              className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
            />
          </div>
          <label htmlFor="n-urgent" className="inline-flex min-h-11 items-center gap-2.5 cursor-pointer">
            <input
              id="n-urgent"
              type="checkbox"
              checked={nUrgent}
              onChange={(e) => setNUrgent(e.target.checked)}
              className="h-5 w-5 accent-[#102B52]"
            />
            <span className="text-xs font-semibold text-slate-700">
              Mark as Urgent / Important
            </span>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={noticeSaving}
              aria-busy={noticeSaving}
              onAnimationEnd={() => setNoticeShake(false)}
              className={`sps-btn-primary inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#102B52] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1D4F91] disabled:opacity-60 cursor-pointer ${
                noticeShake ? "animate-button-shake" : ""
              }`}
            >
              {noticeSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : noticeSaved ? (
                <CheckCircle2 className="h-4 w-4 animate-success-pop text-emerald-300" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {noticeSaving
                  ? "Saving…"
                  : noticeSaved
                  ? "Saved"
                  : editingNoticeId
                  ? "Save Changes"
                  : "Save Notice Draft"}
              </span>
            </button>
            {editingNoticeId && (
              <button
                type="button"
                onClick={cancelEditNotice}
                className="sps-btn min-h-11 rounded-xl border border-[#9E947E] px-4 py-2.5 text-sm font-semibold text-[#4A586E] hover:bg-[#D4CCB9] cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {notices.length > 0 && (
            <div className="rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex min-h-11 items-center gap-2 text-xs font-bold text-[#102B52] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allNoticesSelected}
                    onChange={toggleSelectAllNotices}
                    className="h-5 w-5 rounded border-[#9E947E] text-[#102B52] focus:ring-[#102B52]"
                  />
                  <span>Select all notices ({notices.length})</span>
                </label>
                {selectedNoticeIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedNoticeIds([]);
                      setConfirmBulkDeleteNotices(false);
                    }}
                    className="sps-btn inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-semibold text-[#1D4F91] underline hover:text-[#102B52] cursor-pointer"
                  >
                    Clear ({selectedNoticeIds.length})
                  </button>
                )}
              </div>

              {selectedNoticeIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 border-t border-[#DDD7CA] pt-2.5">
                  <button
                    type="button"
                    onClick={() => applyBulkNoticePublish(true)}
                    disabled={bulkNoticeBusy}
                    aria-busy={bulkNoticeBusy && bulkNoticeAction === "publish"}
                    className="sps-btn-primary inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#102B52] px-3 py-2 text-xs font-bold text-white hover:bg-[#1D4F91] disabled:opacity-50 cursor-pointer"
                  >
                    {bulkNoticeBusy && bulkNoticeAction === "publish" && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    )}
                    <span>Publish Selected ({selectedNoticeIds.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBulkNoticePublish(false)}
                    disabled={bulkNoticeBusy}
                    aria-busy={bulkNoticeBusy && bulkNoticeAction === "draft"}
                    className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#102B52] bg-white px-3 py-2 text-xs font-bold text-[#102B52] hover:bg-[#E4DDD0] disabled:opacity-50 cursor-pointer"
                  >
                    {bulkNoticeBusy && bulkNoticeAction === "draft" && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    )}
                    <span>Move to Draft ({selectedNoticeIds.length})</span>
                  </button>
                  {confirmBulkDeleteNotices ? (
                    <>
                      <button
                        type="button"
                        onClick={applyBulkNoticeDelete}
                        disabled={bulkNoticeBusy}
                        aria-busy={bulkNoticeBusy && bulkNoticeAction === "delete"}
                        className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-red-700 px-3 py-2 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer"
                      >
                        {bulkNoticeBusy && bulkNoticeAction === "delete" && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        )}
                        <span>Confirm Delete ({selectedNoticeIds.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmBulkDeleteNotices(false)}
                        disabled={bulkNoticeBusy}
                        className="sps-btn min-h-11 rounded-lg border border-[#9E947E] px-3 py-2 text-xs font-semibold text-[#4A586E] hover:bg-[#E4DDD0] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmBulkDeleteNotices(true)}
                      disabled={bulkNoticeBusy}
                      className="sps-btn min-h-11 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                    >
                      Delete Selected ({selectedNoticeIds.length})
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {notices.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col gap-3 rounded-xl border p-4 transition-shadow sm:flex-row sm:items-start sm:justify-between ${
                selectedNoticeIds.includes(item.id)
                  ? "border-[#102B52] bg-[#FAF8F4] ring-2 ring-[#102B52]/20"
                  : "border-[#B3AA96] bg-[#E4DDD0]"
              }`}
            >
              <div className="flex min-w-0 items-start gap-2.5 sm:gap-3">
                <label className="inline-flex min-h-11 min-w-11 -ml-2 -mt-2 items-center justify-center rounded-lg cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={selectedNoticeIds.includes(item.id)}
                    onChange={() => toggleSelectNotice(item.id)}
                    aria-label={`Select notice ${item.title}`}
                    className="h-5 w-5 rounded border-[#9E947E] text-[#102B52] focus:ring-[#102B52] cursor-pointer"
                  />
                </label>
                <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase">
                  <span className="text-[#1D4F91]">{item.type}</span>
                  {item.is_urgent && (
                    <span className="text-amber-700">• Urgent</span>
                  )}
                  <span
                    className={
                      item.is_published ? "text-emerald-700" : "text-slate-400"
                    }
                  >
                    • {item.is_published ? "Published" : "Draft"}
                  </span>
                </div>
                <h3 className="mt-1 font-heading text-sm font-bold text-[#102B52] break-words">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-[#4A586E] break-words">{item.summary}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => startEditNotice(item)}
                  disabled={noticeActionId === item.id}
                  aria-label={`Edit ${item.title}`}
                  className="sps-btn-icon inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[#B3AA96] p-2 text-[#102B52] hover:bg-[#D4CCB9] disabled:opacity-50 cursor-pointer"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => startEditNotice(item)}
                  disabled={noticeActionId === item.id}
                  aria-label={`Edit ${item.title}`}
                  className="rounded-lg border border-[#B3AA96] p-2 text-[#102B52] hover:bg-[#D4CCB9] disabled:opacity-50"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleNoticePublish(item)}
                  disabled={noticeActionId === item.id}
                  aria-busy={noticeActionId === item.id}
                  aria-label={item.is_published ? `Unpublish ${item.title}` : `Publish ${item.title}`}
                  className="sps-btn-icon inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[#B3AA96] p-2 text-[#4A586E] hover:bg-[#D4CCB9] disabled:opacity-50 cursor-pointer"
                >
                  {noticeActionId === item.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : item.is_published ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </button>
                {confirmDeleteNoticeId === item.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => deleteNotice(item)}
                      disabled={noticeActionId === item.id}
                      aria-busy={noticeActionId === item.id}
                      className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer"
                    >
                      {noticeActionId === item.id && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      )}
                      <span>Confirm Delete</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteNoticeId(null)}
                      className="sps-btn min-h-11 rounded-lg border border-[#B3AA96] px-3 py-2 text-xs font-semibold text-[#4A586E] hover:bg-[#D4CCB9] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteNoticeId(item.id)}
                    disabled={noticeActionId === item.id}
                    aria-label={`Delete ${item.title}`}
                    className="sps-btn-icon inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Gallery Management Section */}
      <section className="grid gap-6 lg:grid-cols-12 border-t border-[#B3AA96] pt-8">
        <form
          onSubmit={createGalleryItem}
          className="lg:col-span-5 rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-6 space-y-4 h-fit"
        >
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            Add Campus Gallery Photo
          </h2>
          <div>
            <label htmlFor="g-title" className="block text-xs font-bold text-[#4A586E]">
              Title *
            </label>
            <input
              id="g-title"
              required
              value={gTitle}
              onChange={(e) => setGTitle(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
            />
          </div>
          <div>
            <label htmlFor="g-cat" className="block text-xs font-bold text-[#4A586E]">
              Category
            </label>
            <select
              id="g-cat"
              value={gCategory}
              onChange={(e) => setGCategory(e.target.value as GalleryCategory)}
              className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
            >
              <option value="CAMPUS">CAMPUS</option>
              <option value="ACADEMICS">ACADEMICS</option>
              <option value="SPORTS">SPORTS</option>
              <option value="EVENTS">EVENTS</option>
            </select>
          </div>
          <div>
            <label htmlFor="g-url" className="block text-xs font-bold text-[#4A586E]">
              Private Staging Path (<code>private-staging</code>) *
            </label>
            <div className="mt-1 flex items-center gap-2">
              <input
                id="g-url"
                type="text"
                required
                readOnly
                value={gStagedPath}
                placeholder="Upload a PNG/JPG/WebP to stage..."
                className="min-h-11 min-w-0 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
              />
              <label
                aria-busy={uploadingImage}
                className="sps-btn inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#9E947E] bg-[#D4CCB9] px-3 py-2 text-xs font-semibold text-[#102B52] hover:bg-[#C2CEE0]"
              >
                {uploadingImage ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                <span>{uploadingImage ? "Staging..." : "Upload"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  disabled={uploadingImage}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    void handleGalleryImageUpload(file);
                  }}
                />
              </label>
            </div>
            <p className="mt-1 text-[11px] text-[#4A586E]">
              PNG, JPG, or WebP • Max 5 MB (staged in{" "}
              <code>private-staging</code> until parental consent &amp; senior admin approval)
            </p>
          </div>
          <div>
            <label htmlFor="g-cap" className="block text-xs font-bold text-[#4A586E]">
              Caption (Optional)
            </label>
            <input
              id="g-cap"
              value={gCaption}
              onChange={(e) => setGCaption(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={gallerySaving}
            aria-busy={gallerySaving}
            onAnimationEnd={() => setGalleryShake(false)}
            className={`sps-btn-primary inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#102B52] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1D4F91] disabled:opacity-60 cursor-pointer ${
              galleryShake ? "animate-button-shake" : ""
            }`}
          >
            {gallerySaving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : gallerySaved ? (
              <CheckCircle2 className="h-4 w-4 animate-success-pop text-emerald-300" aria-hidden="true" />
            ) : (
              <Plus className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{gallerySaving ? "Adding…" : gallerySaved ? "Added" : "Add Photo"}</span>
          </button>
        </form>

        <div className="lg:col-span-7 grid grid-cols-1 gap-4 md:grid-cols-2">
          {gallery.map((item) => {
            const consentStatus = item.consent_status ?? "PENDING";
            const isApprovedAndLive =
              item.is_published &&
              consentStatus === "VERIFIED" &&
              Boolean(item.approved_by);
            const busy = galleryActionId === item.id;

            return (
              <div
                key={item.id}
                className="overflow-hidden rounded-xl border border-[#B3AA96] bg-[#E4DDD0]"
              >
                <div className="aspect-4/3 bg-[#D4CCB9] flex items-center justify-center">
                  {item.image_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="px-3 text-center text-xs font-semibold text-[#4A586E]">
                      {consentStatus === "WITHDRAWN"
                        ? "Consent Withdrawn — Public File Removed"
                        : "Private Staging (Awaiting Consent Approval)"}
                    </span>
                  )}
                </div>
                <div className="space-y-2 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#1D4F91]">
                        {item.category}
                      </span>
                      <p className="text-xs font-bold text-[#102B52]">
                        {item.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => deleteGalleryItem(item.id)}
                      aria-label="Delete gallery item"
                      className="sps-btn-icon inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                    <span
                      className={`rounded-full px-2 py-0.5 ${
                        consentStatus === "VERIFIED"
                          ? "bg-emerald-100 text-emerald-800"
                          : consentStatus === "WITHDRAWN"
                          ? "bg-red-100 text-red-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      Consent: {consentStatus}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 ${
                        isApprovedAndLive
                          ? "bg-[#102B52] text-[#FAF8F4]"
                          : "bg-[#D4CCB9] text-[#3B495C]"
                      }`}
                    >
                      {isApprovedAndLive ? "Approved & Live" : "Not Public"}
                    </span>
                  </div>

                  {item.consent_reference ? (
                    <p className="text-[11px] text-[#4A586E]">
                      Ref: {item.consent_reference}
                      {item.consent_date ? ` (${item.consent_date})` : ""}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {!isApprovedAndLive && consentStatus !== "WITHDRAWN" && (
                      <button
                        type="button"
                        disabled={busy}
                        aria-busy={busy}
                        onClick={() => approveAndPublishGalleryItem(item)}
                        className="sps-btn-primary inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#102B52] px-3 py-2 text-xs font-bold text-white hover:bg-[#1D4F91] disabled:opacity-50 cursor-pointer"
                      >
                        {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                        <span>Verify Consent &amp; Publish</span>
                      </button>
                    )}
                    {consentStatus !== "WITHDRAWN" && (
                      <button
                        type="button"
                        disabled={busy}
                        aria-busy={busy}
                        onClick={() => withdrawGalleryConsent(item)}
                        className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-red-300 bg-white/70 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                      >
                        {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                        <span>Withdraw Consent</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
