"use client";

import { useState } from "react";
import { Eye, EyeOff, Loader2, Plus, Trash2, Upload } from "lucide-react";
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
  const [gImageUrl, setGImageUrl] = useState("");
  const [gCaption, setGCaption] = useState("");

  const createNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFeedback("Supabase is not configured.");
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

    if (error) {
      setFeedback(`Error creating notice: ${error.message}`);
      return;
    }

    setNotices((prev) => [data as NoticeEvent, ...prev]);
    setNTitle("");
    setNSummary("");
    setNUrgent(false);
    setNDate("");
    setNPdf("");
    setFeedback("Notice/Event saved as draft. Click Publish when ready.");
  };

  const toggleNoticePublish = async (item: NoticeEvent) => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("notices_events")
      .update({ is_published: !item.is_published })
      .eq("id", item.id);
    if (!error) {
      setNotices((prev) =>
        prev.map((n) =>
          n.id === item.id ? { ...n, is_published: !n.is_published } : n
        )
      );
    }
  };

  const deleteNotice = async (id: string) => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from("notices_events").delete().eq("id", id);
    if (!error) {
      setNotices((prev) => prev.filter((n) => n.id !== id));
    }
  };

  const handleGalleryImageUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingImage(true);
    setFeedback("");
    setFeedbackError(false);

    const { url, error } = await uploadSchoolMediaImage(file, "gallery");
    setUploadingImage(false);

    if (error || !url) {
      setFeedbackError(true);
      setFeedback(error ?? "Image upload failed.");
      return;
    }

    setGImageUrl(url);
    setFeedbackError(false);
    setFeedback("Image uploaded to school-media. Click \"Add Photo\" to publish.");
  };

  const createGalleryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setFeedbackError(true);
      setFeedback("Supabase is not configured.");
      return;
    }

    const { data, error } = await supabase
      .from("gallery_items")
      .insert({
        title: gTitle.trim(),
        category: gCategory,
        image_url: gImageUrl.trim(),
        caption: gCaption.trim(),
        is_published: false,
        consent_status: "PENDING",
      })
      .select()
      .single();

    if (error) {
      setFeedbackError(true);
      setFeedback(`Error adding gallery item: ${error.message}`);
      return;
    }

    setGallery((prev) => [data as GalleryItem, ...prev]);
    setGTitle("");
    setGImageUrl("");
    setGCaption("");
    setFeedbackError(false);
    setFeedback("Gallery photo saved as draft pending consent verification.");
  };

  const deleteGalleryItem = async (id: string) => {
    if (!window.confirm("Remove this photograph from the gallery?")) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;
    const { error } = await supabase.from("gallery_items").delete().eq("id", id);
    if (!error) {
      setGallery((prev) => prev.filter((g) => g.id !== id));
    }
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
            Add Notice / Event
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
              className="mt-1 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-sm text-[#1E2A3A]"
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
              className="mt-1 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-sm text-[#1E2A3A]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="n-type" className="block text-xs font-bold text-[#4A586E]">
                Type
              </label>
              <select
                id="n-type"
                value={nType}
                onChange={(e) => setNType(e.target.value as NoticeType)}
                className="mt-1 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-sm text-[#1E2A3A]"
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
                className="mt-1 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-sm text-[#1E2A3A]"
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
              className="mt-1 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-sm text-[#1E2A3A]"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              id="n-urgent"
              type="checkbox"
              checked={nUrgent}
              onChange={(e) => setNUrgent(e.target.checked)}
              className="h-4 w-4 accent-[#102B52]"
            />
            <label htmlFor="n-urgent" className="text-xs font-semibold text-slate-700">
              Mark as Urgent / Important
            </label>
          </div>
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#102B52] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1D4F91]"
          >
            <Plus className="h-4 w-4" />
            <span>Publish Item</span>
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {notices.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-4 rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-4"
            >
              <div>
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase">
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
                <h3 className="mt-1 font-heading text-sm font-bold text-[#102B52]">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-[#4A586E]">{item.summary}</p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleNoticePublish(item)}
                  aria-label={item.is_published ? "Unpublish" : "Publish"}
                  className="rounded-lg border border-[#B3AA96] p-2 text-[#4A586E] hover:bg-[#D4CCB9]"
                >
                  {item.is_published ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => deleteNotice(item.id)}
                  aria-label="Delete notice"
                  className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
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
              className="mt-1 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-sm text-[#1E2A3A]"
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
              className="mt-1 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-sm text-[#1E2A3A]"
            >
              <option value="CAMPUS">CAMPUS</option>
              <option value="ACADEMICS">ACADEMICS</option>
              <option value="SPORTS">SPORTS</option>
              <option value="EVENTS">EVENTS</option>
            </select>
          </div>
          <div>
            <label htmlFor="g-url" className="block text-xs font-bold text-[#4A586E]">
              Image URL (Supabase Storage `school-media`) *
            </label>
            <div className="mt-1 flex items-center gap-2">
              <input
                id="g-url"
                type="text"
                required
                value={gImageUrl}
                onChange={(e) => setGImageUrl(e.target.value)}
                placeholder="https://... or /school-assets/..."
                className="w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-sm text-[#1E2A3A]"
              />
              <label className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#9E947E] bg-[#D4CCB9] px-3 py-2 text-xs font-semibold text-[#102B52] hover:bg-[#C2CEE0]">
                {uploadingImage ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                <span>{uploadingImage ? "Uploading..." : "Upload"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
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
            <p className="mt-1 text-[11px] text-[#5A6778]">
              PNG, JPG, WebP, or SVG • Max 5 MB (uploads to{" "}
              <code>school-media</code>)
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
              className="mt-1 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-sm text-[#1E2A3A]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#102B52] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1D4F91]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Photo</span>
          </button>
        </form>

        <div className="lg:col-span-7 grid gap-4 sm:grid-cols-2">
          {gallery.map((item) => (
            <div
              key={item.id}
              className="overflow-hidden rounded-xl border border-[#B3AA96] bg-[#E4DDD0]"
            >
              <div className="aspect-4/3 bg-[#D4CCB9]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image_url}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between p-3">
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
                  onClick={() => deleteGalleryItem(item.id)}
                  aria-label="Delete gallery item"
                  className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
