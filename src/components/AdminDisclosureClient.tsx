"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Plus, Save, Trash2, Upload } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type {
  ClassXResultRow,
  DisclosureDocStatus,
  DisclosureInfo,
} from "@/lib/types";

const SAFETY_CERT_KEYS = new Set([
  "building_safety",
  "fire_safety",
  "water_health_sanitation",
]);

function getExpiryWarning(validity: string): string | null {
  const trimmed = validity.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const date = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  const daysLeft = Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return `Expired ${Math.abs(daysLeft)} day(s) ago`;
  if (daysLeft <= 30) return `Expires in ${daysLeft} day(s)`;
  return null;
}

export function AdminDisclosureClient({
  initialDisclosure,
}: {
  initialDisclosure: DisclosureInfo;
}) {
  const [form, setForm] = useState<DisclosureInfo>(initialDisclosure);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveShake, setSaveShake] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const expiryAlerts = useMemo(() => {
    return form.section_b_documents
      .filter((doc) => SAFETY_CERT_KEYS.has(doc.key))
      .map((doc) => ({
        title: doc.title,
        warning: getExpiryWarning(doc.validity),
      }))
      .filter((item) => Boolean(item.warning));
  }, [form.section_b_documents]);

  const uploadPdfToBucket = async (
    file: File,
    key: string,
    onUrl: (url: string) => void
  ) => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setStatusMsg("Supabase is not configured.");
      return;
    }

    setUploadingKey(key);
    setStatusMsg("");

    const path = `disclosures/${key}-${Date.now()}.pdf`;
    const { error } = await supabase.storage
      .from("public-disclosures")
      .upload(path, file, { upsert: true, contentType: "application/pdf" });

    if (error) {
      setUploadingKey(null);
      setStatusMsg(`Upload failed: ${error.message}`);
      return;
    }

    const { data } = supabase.storage
      .from("public-disclosures")
      .getPublicUrl(path);

    onUrl(data.publicUrl);
    setIsDirty(true);
    setUploadingKey(null);
    setStatusMsg("PDF uploaded. Click 'Save Disclosure' to publish.");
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
      .from("disclosure_info")
      .update({
        ...form,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    setSaving(false);
    if (error) {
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
    setStatusMsg("Mandatory Public Disclosure saved successfully.");
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 1800);
  };

  const updateDocRow = (
    idx: number,
    patch: Partial<{
      issuing_authority: string;
      validity: string;
      status: DisclosureDocStatus;
      pdf_url: string;
    }>
  ) => {
    setForm((prev) => ({
      ...prev,
      section_b_documents: prev.section_b_documents.map((doc, i) =>
        i === idx ? { ...doc, ...patch } : doc
      ),
    }));
    setIsDirty(true);
  };

  const addClassXRow = () => {
    setForm((prev) => ({
      ...prev,
      class_x_results: [
        ...prev.class_x_results,
        {
          year: "",
          registered: "",
          passed: "",
          pass_percentage: "",
          remarks: "",
        },
      ],
    }));
    setIsDirty(true);
  };

  const updateClassXRow = (
    idx: number,
    field: keyof ClassXResultRow,
    val: string
  ) => {
    setForm((prev) => ({
      ...prev,
      class_x_results: prev.class_x_results.map((r, i) => {
        if (i !== idx) return r;
        const updated = { ...r, [field]: val };
        if (field === "registered" || field === "passed") {
          const registeredNum = Number(updated.registered);
          const passedNum = Number(updated.passed);
          if (
            updated.registered.trim() !== "" &&
            updated.passed.trim() !== "" &&
            Number.isFinite(registeredNum) &&
            Number.isFinite(passedNum) &&
            registeredNum > 0 &&
            passedNum >= 0
          ) {
            const pct = ((passedNum / registeredNum) * 100)
              .toFixed(2)
              .replace(/\.00$/, "");
            updated.pass_percentage = `${pct}%`;
          }
        }
        return updated;
      }),
    }));
    setIsDirty(true);
  };

  const removeClassXRow = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      class_x_results: prev.class_x_results.filter((_, i) => i !== idx),
    }));
    setIsDirty(true);
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#102B52]">
            CBSE Mandatory Public Disclosure (Appendix-IX)
          </h1>
          <p className="text-sm text-[#4A586E]">
            Strictly Pre-Nursery to Class X. Upload self-attested PDFs to{" "}
            <code className="font-mono">public-disclosures</code>. Enter safety
            certificate dates as <code className="font-mono">YYYY-MM-DD</code>{" "}
            for automatic expiry alerts.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          aria-busy={saving}
          onAnimationEnd={() => setSaveShake(false)}
          className={`sps-btn-primary inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1D4F91] disabled:opacity-60 sm:w-auto cursor-pointer ${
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
          <span>{saving ? "Saving…" : saveSuccess ? "Saved" : "Save Disclosure"}</span>
        </button>
      </div>

      {expiryAlerts.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-1.5"
        >
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4 text-amber-700" />
            <span>Certificate Expiry Warning</span>
          </div>
          {expiryAlerts.map((a) => (
            <p key={a.title}>
              <strong>{a.warning}:</strong> {a.title}
            </p>
          ))}
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] px-4 py-3 text-sm font-semibold text-[#1D4F91]"
        >
          {statusMsg}
        </div>
      )}

      {/* Section A */}
      <div className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-6 space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#102B52]">
          Section A: General Information
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(
            [
              ["affiliation_no", "Affiliation No. (If applicable)"],
              ["school_code", "School Code (If applicable)"],
              ["complete_address", "Complete Address with PIN Code"],
              ["principal_name_qualification", "Principal Name & Qualification"],
              ["school_email", "School Email ID"],
              ["contact_details", "Contact Details"],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label
                htmlFor={key}
                className="block text-xs font-bold uppercase tracking-wider text-[#4A586E]"
              >
                {label}
              </label>
              <input
                id={key}
                type="text"
                value={form[key]}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, [key]: e.target.value }));
                  setIsDirty(true);
                }}
                className="mt-1.5 w-full min-h-11 rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Section B */}
      <div className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-6 space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#102B52]">
          Section B: Documents &amp; Information (8 Standard Rows)
        </h2>
        <div className="space-y-4">
          {form.section_b_documents.map((doc, idx) => (
            <div
              key={doc.key}
              className="rounded-xl border border-[#B3AA96] bg-[#D4CCB9] p-4 space-y-3"
            >
              <p className="text-sm font-semibold text-[#102B52]">
                {idx + 1}. {doc.title}
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  aria-label={`Issuing Authority for ${doc.title}`}
                  placeholder="Issuing Authority"
                  value={doc.issuing_authority ?? ""}
                  onChange={(e) =>
                    updateDocRow(idx, { issuing_authority: e.target.value })
                  }
                  className="min-h-11 rounded-lg border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-xs"
                />
                <input
                  type="text"
                  aria-label={`Valid Until for ${doc.title}`}
                  placeholder="YYYY-MM-DD or text"
                  value={doc.validity}
                  onChange={(e) => updateDocRow(idx, { validity: e.target.value })}
                  className="min-h-11 rounded-lg border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-xs"
                />
                <select
                  aria-label={`Status for ${doc.title}`}
                  value={doc.status}
                  onChange={(e) =>
                    updateDocRow(idx, {
                      status: e.target.value as DisclosureDocStatus,
                    })
                  }
                  className="min-h-11 rounded-lg border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base font-semibold text-[#1E2A3A] sm:text-xs"
                >
                  <option value="PENDING_UPLOAD">Pending Upload</option>
                  <option value="UPLOADED">Uploaded</option>
                  <option value="NOT_APPLICABLE">Not Applicable</option>
                </select>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    aria-label={`PDF URL for ${doc.title}`}
                    placeholder="PDF URL"
                    value={doc.pdf_url}
                    onChange={(e) =>
                      updateDocRow(idx, { pdf_url: e.target.value })
                    }
                    className="min-h-11 min-w-0 flex-1 rounded-lg border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-xs"
                  />
                  <label
                    aria-busy={uploadingKey === doc.key}
                    className="sps-btn-primary cursor-pointer inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg bg-[#102B52] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1D4F91]"
                  >
                    {uploadingKey === doc.key ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{uploadingKey === doc.key ? "…" : "PDF"}</span>
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file) {
                          uploadPdfToBucket(file, doc.key, (url) =>
                            updateDocRow(idx, { pdf_url: url, status: "UPLOADED" })
                          );
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section C */}
      <div className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-6 space-y-5">
        <h2 className="font-heading text-lg font-bold text-[#102B52]">
          Section C: Result &amp; Academics (Up to Class X Only)
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(
            [
              ["fee_structure_pdf_url", "Fee Structure PDF URL"],
              ["academic_calendar_pdf_url", "Annual Academic Calendar PDF URL"],
              ["smc_list_pdf_url", "SMC List PDF URL"],
              ["pta_list_pdf_url", "PTA List PDF URL"],
              [
                "annual_report_pdf_url",
                "Annual School Report PDF URL (Clause 14.5)",
              ],
              [
                "last_three_year_result_pdf_url",
                "Class X Last 3-Year Result PDF URL",
              ],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label
                htmlFor={key}
                className="block text-xs font-bold uppercase tracking-wider text-[#4A586E]"
              >
                {label}
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id={key}
                  type="url"
                  value={form[key]}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, [key]: e.target.value }));
                    setIsDirty(true);
                  }}
                  placeholder="https://..."
                  className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
                />
                <label
                  aria-busy={uploadingKey === key}
                  className="sps-btn-primary cursor-pointer inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-[#102B52] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4F91]"
                >
                  {uploadingKey === key ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{uploadingKey === key ? "…" : "Upload"}</span>
                  <input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) {
                        uploadPdfToBucket(file, key, (url) =>
                          setForm((prev) => ({ ...prev, [key]: url }))
                        );
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-[#B3AA96] pt-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-sm font-bold text-[#102B52]">
              Class X Board Results (Last 3 Years)
            </h3>
            <button
              type="button"
              onClick={addClassXRow}
              className="sps-btn inline-flex min-h-11 items-center gap-1 rounded-lg border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-xs font-semibold text-[#102B52] hover:bg-[#D4CCB9] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Year Row</span>
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            {form.class_x_results.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6 items-center rounded-lg bg-[#D4CCB9] p-2.5 border border-[#B3AA96]"
              >
                <input
                  placeholder="Year"
                  value={row.year}
                  onChange={(e) => updateClassXRow(idx, "year", e.target.value)}
                  className="min-h-11 rounded border border-[#9E947E] bg-[#E4DDD0] px-2.5 py-2 text-base text-[#1E2A3A] sm:text-xs"
                />
                <input
                  placeholder="Registered"
                  value={row.registered}
                  onChange={(e) =>
                    updateClassXRow(idx, "registered", e.target.value)
                  }
                  className="min-h-11 rounded border border-[#9E947E] bg-[#E4DDD0] px-2.5 py-2 text-base text-[#1E2A3A] sm:text-xs"
                />
                <input
                  placeholder="Passed"
                  value={row.passed}
                  onChange={(e) => updateClassXRow(idx, "passed", e.target.value)}
                  className="min-h-11 rounded border border-[#9E947E] bg-[#E4DDD0] px-2.5 py-2 text-base text-[#1E2A3A] sm:text-xs"
                />
                <input
                  placeholder="Pass %"
                  value={row.pass_percentage}
                  onChange={(e) =>
                    updateClassXRow(idx, "pass_percentage", e.target.value)
                  }
                  className="min-h-11 rounded border border-[#9E947E] bg-[#E4DDD0] px-2.5 py-2 text-base text-[#1E2A3A] sm:text-xs"
                />
                <input
                  placeholder="Remarks"
                  value={row.remarks}
                  onChange={(e) =>
                    updateClassXRow(idx, "remarks", e.target.value)
                  }
                  className="min-h-11 rounded border border-[#9E947E] bg-[#E4DDD0] px-2.5 py-2 text-base text-[#1E2A3A] sm:text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeClassXRow(idx)}
                  aria-label="Remove year row"
                  className="sps-btn-icon inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-red-200 bg-[#E4DDD0] p-2 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section D */}
      <div className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-6 space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#102B52]">
          Section D: Staff (Teaching — TGT, PRT, Pre-Primary/NTT; NO PGT)
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(
            [
              ["vice_principal", "Vice Principal / Headmistress (If applicable)"],
              ["total_teachers", "Total No. of Teachers"],
              ["tgt_count", "TGT Count"],
              ["prt_count", "PRT Count"],
              ["ntt_preprimary_count", "Pre-Primary / NTT Count"],
              ["teacher_section_ratio", "Teachers–Section Ratio"],
              ["special_educator", "Special Educator"],
              ["counsellor_wellness_teacher", "Counsellor & Wellness Teacher"],
              ["staff_qualification_pdf_url", "Staff Qualification PDF URL"],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label
                htmlFor={key}
                className="block text-xs font-bold uppercase tracking-wider text-[#4A586E]"
              >
                {label}
              </label>
              {key === "staff_qualification_pdf_url" ? (
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    id={key}
                    type="url"
                    value={form[key]}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, [key]: e.target.value }));
                      setIsDirty(true);
                    }}
                    placeholder="https://..."
                    className="min-w-0 flex-1 min-h-11 rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
                  />
                  <label
                    aria-busy={uploadingKey === key}
                    className="sps-btn-primary cursor-pointer inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-[#102B52] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4F91]"
                  >
                    {uploadingKey === key ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{uploadingKey === key ? "…" : "Upload"}</span>
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file) {
                          uploadPdfToBucket(file, key, (url) =>
                            setForm((prev) => ({ ...prev, [key]: url }))
                          );
                        }
                      }}
                    />
                  </label>
                </div>
              ) : (
                <input
                  id={key}
                  type="text"
                  value={form[key]}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, [key]: e.target.value }));
                    setIsDirty(true);
                  }}
                  className="mt-1.5 w-full min-h-11 rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Section E */}
      <div className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-6 space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#102B52]">
          Section E: School Infrastructure
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(
            [
              ["campus_area_sqm", "Campus Area (sq. mtr)"],
              ["classrooms_count_size", "Classrooms (Count & Size)"],
              ["labs_count_size", "Laboratories incl. Computer Lab"],
              ["library_details", "Library (No. & Size in sq. mtr)"],
              ["internet_facility", "Internet Facility (Yes / No)"],
              ["girls_toilets", "No. of Girls Toilets"],
              ["boys_toilets", "No. of Boys Toilets"],
              ["cwsn_toilets", "No. of CWSN Toilets"],
              ["inspection_youtube_url", "Inspection YouTube Video URL"],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label
                htmlFor={key}
                className="block text-xs font-bold uppercase tracking-wider text-[#4A586E]"
              >
                {label}
              </label>
              <input
                id={key}
                type="text"
                value={form[key]}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, [key]: e.target.value }));
                  setIsDirty(true);
                }}
                className="mt-1.5 w-full min-h-11 rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
