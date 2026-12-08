"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { SchoolSettings } from "@/lib/types";

export function AdminSettingsClient({
  initialSettings,
}: {
  initialSettings: SchoolSettings;
}) {
  const [form, setForm] = useState<SchoolSettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const handleChange = (field: keyof SchoolSettings, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setStatusMsg("Supabase is not configured.");
      return;
    }

    setSaving(true);
    setStatusMsg("");

    const { error } = await supabase
      .from("school_settings")
      .update({
        ...form,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    setSaving(false);
    if (error) {
      setStatusMsg(`Save failed: ${error.message}`);
      return;
    }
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
          <p className="text-sm text-slate-600">
            Manage contact details, Principal&apos;s message, About Us content,
            and optional external ERP links.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1D4F91] disabled:opacity-60"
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
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#1D4F91]"
        >
          {statusMsg}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <h2 className="font-heading text-lg font-bold text-[#102B52]">
          General Contact, Media &amp; Principal
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {textFields.map((field) => (
            <div key={field.key}>
              <label
                htmlFor={field.key}
                className="block text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                {field.label}
              </label>
              <input
                id={field.key}
                type="text"
                value={String(form[field.key] ?? "")}
                onChange={(e) => handleChange(field.key, e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <h2 className="font-heading text-lg font-bold text-[#102B52]">
          About Us &amp; Principal&apos;s Message
        </h2>
        <div className="space-y-4">
          {textareaFields.map((field) => (
            <div key={field.key}>
              <label
                htmlFor={field.key}
                className="block text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                {field.label}
              </label>
              <textarea
                id={field.key}
                rows={3}
                value={String(form[field.key] ?? "")}
                onChange={(e) => handleChange(field.key, e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            Optional External ERP Links (Zero-ERP Policy)
          </h2>
          <p className="text-xs text-slate-500">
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
                className="block text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                {item.label}
              </label>
              <input
                id={item.key}
                type="url"
                value={form[item.key]}
                onChange={(e) => handleChange(item.key, e.target.value)}
                placeholder="https://..."
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
