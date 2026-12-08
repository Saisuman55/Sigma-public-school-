"use client";

import { useState } from "react";
import { Loader2, Save, Upload } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { uploadSchoolMediaImage } from "@/lib/media-upload";
import type { SchoolSettings } from "@/lib/types";

export function AdminSettingsClient({
  initialSettings,
}: {
  initialSettings: SchoolSettings;
}) {
  const [form, setForm] = useState<SchoolSettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<
    "logo_url" | "principal_photo_url" | null
  >(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [isError, setIsError] = useState(false);

  const handleChange = (field: keyof SchoolSettings, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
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
    setIsError(false);
    setStatusMsg(
      `${field === "logo_url" ? "School logo" : "Principal portrait"} uploaded to school-media. Click "Save Settings" to persist.`
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setIsError(true);
      setStatusMsg("Supabase is not configured.");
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
      return;
    }
    setIsError(false);
    setStatusMsg("School settings saved successfully.");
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
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1D4F91] disabled:opacity-60 sm:w-auto"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>Save Settings</span>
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

      <div className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-6 space-y-5">
        <h2 className="font-heading text-lg font-bold text-[#102B52]">
          General Contact, Media &amp; Principal
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {textFields.map((field) => {
            const isUploadable =
              field.key === "logo_url" || field.key === "principal_photo_url";
            const uploadKey = isUploadable
              ? (field.key as "logo_url" | "principal_photo_url")
              : null;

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
                    value={String(form[field.key] ?? "")}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-sm text-[#1E2A3A]"
                  />
                  {uploadKey && (
                    <label className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#9E947E] bg-[#D4CCB9] px-3 py-2 text-xs font-semibold text-[#102B52] hover:bg-[#C2CEE0]">
                      {uploadingField === uploadKey ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      <span>
                        {uploadingField === uploadKey ? "Uploading..." : "Upload"}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="sr-only"
                        disabled={uploadingField !== null}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          void handleImageUpload(uploadKey, file);
                        }}
                      />
                    </label>
                  )}
                </div>
                {uploadKey && (
                  <p className="mt-1 text-[11px] text-[#5A6778]">
                    PNG, JPG, WebP, or SVG • Max 5 MB (uploads to{" "}
                    <code>school-media</code>)
                  </p>
                )}
              </div>
            );
          })}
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
                className="mt-1.5 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-sm text-[#1E2A3A]"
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
          <p className="text-xs text-[#5A6778]">
            Leave blank to hide portal buttons completely. If configured, links
            open in a new tab.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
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
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-sm text-[#1E2A3A]"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
