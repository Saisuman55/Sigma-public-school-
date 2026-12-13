"use client";

import { useEffect, useState } from "react";
import { FileText, HelpCircle } from "lucide-react";
import { AdmissionEnquiryForm } from "@/components/AdmissionEnquiryForm";
import { CbseAdmissionForm } from "@/components/CbseAdmissionForm";
import type { DisclosureInfo, SchoolSettings } from "@/lib/types";

interface AdmissionsTabsClientProps {
  settings: SchoolSettings;
  disclosure: DisclosureInfo;
  telHref: string;
  whatsappUrl: string;
}

export function AdmissionsTabsClient({
  settings,
  disclosure,
  telHref,
  whatsappUrl,
}: AdmissionsTabsClientProps) {
  const [activeTab, setActiveTab] = useState<"application" | "enquiry">(
    "application"
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hash === "#enquiry-form") {
      setActiveTab("enquiry");
    }
  }, []);

  return (
    <div id="admission-form" className="scroll-mt-32 space-y-6">
      <div
        role="tablist"
        aria-label="Admission options"
        className="no-print grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-[#B3AA96] bg-[#EFECE4] p-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "application"}
          onClick={() => setActiveTab("application")}
          className={`sps-btn flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors cursor-pointer ${
            activeTab === "application"
              ? "bg-[#102B52] text-white shadow-sm"
              : "bg-transparent text-[#102B52] hover:bg-[#D4CCB9]"
          }`}
        >
          <FileText className="h-4 w-4 shrink-0 text-[#D9A441]" aria-hidden="true" />
          <span>Step 1: Admission Application Form</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "enquiry"}
          onClick={() => setActiveTab("enquiry")}
          className={`sps-btn flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors cursor-pointer ${
            activeTab === "enquiry"
              ? "bg-[#102B52] text-white shadow-sm"
              : "bg-transparent text-[#102B52] hover:bg-[#D4CCB9]"
          }`}
        >
          <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Have a quick question? Quick Enquiry</span>
        </button>
      </div>

      {activeTab === "application" ? (
        <CbseAdmissionForm
          settings={settings}
          disclosure={disclosure}
          telHref={telHref}
          whatsappUrl={whatsappUrl}
        />
      ) : (
        <div
          id="enquiry-form"
          className="rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] p-5 sm:p-8"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4F91]">
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            <span>Quick Callback / Enquiry Form</span>
          </div>
          <h2
            id="enquiry-form-heading"
            className="mt-1 font-heading text-2xl font-bold text-[#102B52]"
          >
            Submit Quick Admission Enquiry
          </h2>
          <p className="mt-2 text-sm text-[#2B384A]">
            Prefer a callback before filling out the full Admission Application Form?
            Fields marked with <span className="text-red-600">*</span> are required.
          </p>
          <div className="mt-6">
            <AdmissionEnquiryForm telHref={telHref} whatsappUrl={whatsappUrl} />
          </div>
        </div>
      )}
    </div>
  );
}
