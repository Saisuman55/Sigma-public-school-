"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Save, Upload } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { uploadSchoolMediaImage } from "@/lib/media-upload";
import type { SchoolSettings } from "@/lib/types";
import { isSafeLinkUrl } from "@/lib/utils";

export function AdminSettingsClient({
  initialSettings,
}: {
  initialSettings: SchoolSettings;
}) {
  const [form, setForm] = useState<SchoolSettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveShake, setSaveShake] = useState(false);
  const [uploadingField, setUploadingField] = useState<
    "logo_url" | "principal_photo_url" | "academic_calendar_pdf_url" | null
  >(null);
  const [isDirty, setIsDirty] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const handleChange = (field: keyof SchoolSettings, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  const handleImageUpload = async (
    field: "logo_url" | "principal_photo_url",
    file: File | undefined
  ) => {
    if (!file) return;
    setUploadingField(field);
    setStatusMsg("");
    setIsError(false);

    const { url, error } = await uploadSchoolMediaImage(file, "branding");
    setUploadingField(null);

    if (error || !url) {
      setIsError(true);
      setStatusMsg(error ?? "Image upload failed.");
      return;
    }

    setForm((prev) => ({ ...prev, [field]: url }));
    setIsDirty(true);
    setIsError(false);
    setStatusMsg(
      `${field === "logo_url" ? "School logo" : "Principal portrait"} uploaded to school-media. Click "Save Settings" to persist.`
    );
  };

  const handlePdfUpload = async (file: File | undefined) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setIsError(true);
      setStatusMsg("Invalid file type. Please upload a PDF file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setIsError(true);
      setStatusMsg("PDF exceeds the 10 MB size limit.");
      return;
    }

    setUploadingField("academic_calendar_pdf_url");
    setStatusMsg("");
    setIsError(false);

    const formData = new FormData();
    formData.set("file", file);
    formData.set("kind", "pdf");
    formData.set("folder", "disclosures");
    formData.set("publishNow", "true");

    try {
      const res = await fetch("/api/admin/media", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      setUploadingField(null);

      if (!res.ok || !data.url) {
        setIsError(true);
        setStatusMsg(data.error ?? "PDF upload failed.");
        return;
      }

      setForm((prev) => ({ ...prev, academic_calendar_pdf_url: data.url ?? "" }));
      setIsDirty(true);
      setIsError(false);
      setStatusMsg(
        'Academic calendar PDF uploaded. Click "Save Settings" to persist.'
      );
    } catch {
      setUploadingField(null);
      setIsError(true);
      setStatusMsg("Network error while uploading PDF.");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setIsError(true);
      setStatusMsg("Supabase is not configured.");
      setSaveShake(true);
      return;
    }

    setSaving(true);
    setStatusMsg("");
    setIsError(false);

    const { error } = await supabase
      .from("school_settings")
      .update({
        ...form,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    setSaving(false);
    if (error) {
      setIsError(true);
      setStatusMsg(`Save failed: ${error.message}`);
      setSaveShake(true);
      return;
    }

    try {
      await fetch("/api/admin/revalidate", { method: "POST" });
    } catch {
      // Non-blocking cache revalidation
    }

    setIsDirty(false);
    setIsError(false);
    setStatusMsg("School settings saved successfully.");
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 1800);
  };

  const textFields: { key: keyof SchoolSettings; label: string; hint?: string }[] = [
    { key: "address_line", label: "Complete Address with PIN Code" },
    { key: "phone", label: "Official Phone Number (tel:)" },
    { key: "whatsapp_number", label: "WhatsApp Number (10-digit or +91)" },
    { key: "email", label: "Official School Email" },
    { key: "office_hours", label: "School Office Hours" },
    { key: "school_timings", label: "School Timings (Academic)" },
    { key: "logo_url", label: "School Logo URL (CMS / Supabase Storage)" },
    { key: "google_maps_embed_url", label: "Google Maps Embed URL (iframe src)" },
    { key: "principal_name", label: "Principal Name" },
    { key: "principal_qualification", label: "Principal Qualification" },
    { key: "principal_photo_url", label: "Principal Portrait Image URL" },
    { key: "academic_calendar_pdf_url", label: "Annual Academic Calendar PDF URL" },
    { key: "active_academic_session", label: "Active Admission Session (e.g., 2027-28)" },
  ];

  const textareaFields: { key: keyof SchoolSettings; label: string }[] = [
    { key: "principal_message", label: "Principal's Message" },
    { key: "about_history", label: "About Us — School History (Est. 1994)" },
    { key: "about_vision", label: "About Us — Vision" },
    { key: "about_mission", label: "About Us — Mission" },
    { key: "about_philosophy", label: "About Us — Educational Philosophy" },
    { key: "about_management", label: "About Us — Management Overview" },
    { key: "about_methodology", label: "About Us — Teaching Methodology" },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#102B52]">
            School Settings &amp; Content
          </h1>
          <p className="text-sm text-[#4A586E]">
            Manage contact details, Principal&apos;s message, About Us content,
            and optional external ERP links.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          aria-busy={saving}
          onAnimationEnd={() => setSaveShake(false)}
          className={`sps-btn-primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1D4F91] disabled:opacity-60 sm:w-auto cursor-pointer ${
            saveShake ? "animate-button-shake" : ""
          }`}
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : saveSuccess ? (
            <CheckCircle2 className="h-4 w-4 animate-success-pop text-emerald-300" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{saving ? "Saving…" : saveSuccess ? "Saved" : "Save Settings"}</span>
        </button>
      </div>

      {statusMsg && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm font-semibold ${
            isError
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-[#B3AA96] bg-[#E4DDD0] text-[#1D4F91]"
          }`}
        >
          {statusMsg}
        </div>
      )}

      <div className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-6 space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#102B52]">
          Online Admission Portal Status
        </h2>
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-[#102B52] cursor-pointer">
          <input
            type="checkbox"
            checked={form.admissions_open !== false}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, admissions_open: e.target.checked }))
            }
            className="h-4 w-4 rounded border-[#9E947E] text-[#102B52]"
          />
          <span>Online Admission Application Form is Open for Parents</span>
        </label>
        <div>
          <label
            htmlFor="admissions_closed_message"
            className="block text-xs font-bold uppercase tracking-wider text-[#4A586E]"
          >
            Admissions Closed Message (shown when unchecked)
          </label>
          <textarea
            id="admissions_closed_message"
            rows={2}
            value={String(form.admissions_closed_message ?? "")}
            onChange={(e) =>
              handleChange("admissions_closed_message", e.target.value)
            }
            className="mt-1.5 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#FAF8F4] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
          />
        </div>
      </div>

      <div className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-6 space-y-5">
        <h2 className="font-heading text-lg font-bold text-[#102B52]">
          General Contact, Media &amp; Principal
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {textFields.map((field) => {
            const isImageUploadable =
              field.key === "logo_url" || field.key === "principal_photo_url";
            const isPdfUploadable = field.key === "academic_calendar_pdf_url";
            const imageKey = isImageUploadable
              ? (field.key as "logo_url" | "principal_photo_url")
              : null;
            const currentValue = String(form[field.key] ?? "");

            return (
              <div key={field.key}>
                <label
                  htmlFor={field.key}
                  className="block text-xs font-bold uppercase tracking-wider text-[#4A586E]"
                >
                  {field.label}
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    id={field.key}
                    type="text"
                    value={currentValue}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    className="min-w-0 w-full min-h-11 rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
                  />
                  {imageKey && (
                    <label
                      aria-busy={uploadingField === imageKey}
                      className="sps-btn inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#9E947E] bg-[#D4CCB9] px-3 py-2 text-xs font-semibold text-[#102B52] hover:bg-[#C2CEE0]"
                    >
                      {uploadingField === imageKey ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      <span>
                        {uploadingField === imageKey ? "Uploading..." : "Upload"}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="sr-only"
                        disabled={uploadingField !== null}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          void handleImageUpload(imageKey, file);
                        }}
                      />
                    </label>
                  )}
                  {isPdfUploadable && (
                    <label
                      aria-busy={uploadingField === "academic_calendar_pdf_url"}
                      className="sps-btn inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#9E947E] bg-[#D4CCB9] px-3 py-2 text-xs font-semibold text-[#102B52] hover:bg-[#C2CEE0]"
                    >
                      {uploadingField === "academic_calendar_pdf_url" ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      <span>
                        {uploadingField === "academic_calendar_pdf_url"
                          ? "Uploading..."
                          : "Upload PDF"}
                      </span>
                      <input
                        type="file"
                        accept="application/pdf"
                        className="sr-only"
                        disabled={uploadingField !== null}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          void handlePdfUpload(file);
                        }}
                      />
                    </label>
                  )}
                </div>
                {imageKey && (
                  <>
                    <p className="mt-1 text-[11px] text-[#4A586E]">
                      PNG, JPG, or WebP • Max 5 MB (uploads to{" "}
                      <code>school-media</code>)
                    </p>
                    {isSafeLinkUrl(currentValue) && (
                      <div className="mt-2 flex items-center gap-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={currentValue}
                          alt={
                            imageKey === "logo_url"
                              ? "School logo preview"
                              : "Principal portrait preview"
                          }
                          className="h-14 w-14 rounded-lg border border-[#B3AA96] bg-white object-cover"
                        />
                        <span className="text-[11px] text-[#4A586E]">Preview</span>
                      </div>
                    )}
                  </>
                )}
                {isPdfUploadable && (
                  <p className="mt-1 text-[11px] text-[#4A586E]">
                    PDF • Max 10 MB (uploads to{" "}
                    <code>public-disclosures</code>)
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-6 space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#102B52]">
          Online Admission Portal Status
        </h2>
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-[#102B52] cursor-pointer">
          <input
            type="checkbox"
            checked={form.admissions_open !== false}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, admissions_open: e.target.checked }))
            }
            className="h-4 w-4 rounded border-[#9E947E] text-[#102B52]"
          />
          <span>Online Admission Application Form is Open for Parents</span>
        </label>
        <div>
          <label
            htmlFor="admissions_closed_message"
            className="block text-xs font-bold uppercase tracking-wider text-[#4A586E]"
          >
            Admissions Closed Message (shown when unchecked)
          </label>
          <textarea
            id="admissions_closed_message"
            rows={2}
            value={String(form.admissions_closed_message ?? "")}
            onChange={(e) =>
              handleChange("admissions_closed_message", e.target.value)
            }
            className="mt-1.5 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#FAF8F4] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
          />
        </div>
      </div>

      <div className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-6 space-y-5">
        <h2 className="font-heading text-lg font-bold text-[#102B52]">
          About Us &amp; Principal&apos;s Message
        </h2>
        <div className="space-y-4">
          {textareaFields.map((field) => (
            <div key={field.key}>
              <label
                htmlFor={field.key}
                className="block text-xs font-bold uppercase tracking-wider text-[#4A586E]"
              >
                {field.label}
              </label>
              <textarea
                id={field.key}
                rows={3}
                value={String(form[field.key] ?? "")}
                onChange={(e) => handleChange(field.key, e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-6 space-y-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            Optional External ERP Links (Zero-ERP Policy)
          </h2>
          <p className="text-xs text-[#4A586E]">
            Leave blank to hide portal buttons completely. If configured, links
            open in a new tab.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            { key: "external_erp_parent_url" as const, label: "Parent Portal URL" },
            { key: "external_erp_student_url" as const, label: "Student Portal URL" },
            { key: "external_erp_staff_url" as const, label: "Staff Portal URL" },
          ].map((item) => (
            <div key={item.key}>
              <label
                htmlFor={item.key}
                className="block text-xs font-bold uppercase tracking-wider text-[#4A586E]"
              >
                {item.label}
              </label>
              <input
                id={item.key}
                type="url"
                value={form[item.key]}
                onChange={(e) => handleChange(item.key, e.target.value)}
                placeholder="https://..."
                className="mt-1.5 w-full min-h-11 rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
