"use client";

import { useState } from "react";
import { CheckCircle2, Languages } from "lucide-react";
import { Card } from "@/components/ui/card";

type Lang = "en" | "or";

const CONTENT: Record<
  Lang,
  {
    heading: string;
    subtitle: string;
    highlightsTitle: string;
    highlights: { label: string; value: string }[];
    docsTitle: string;
    docs: string[];
    note: string;
  }
> = {
  en: {
    heading: "Admission Summary & Checklist",
    subtitle:
      "Quick guide for parents in Khordha (Pre-Nursery to Class X • Est. 1994)",
    highlightsTitle: "Key Admission Details",
    highlights: [
      { label: "Classes Offered", value: "Pre-Nursery to Class X (CBSE/NCERT)" },
      {
        label: "Age Criteria (as on 1st April)",
        value: "3+ Nursery • 4+ LKG • 5+ UKG / Std-I",
      },
      {
        label: "School Timings",
        value: "8:00 AM – 5:00 PM (Two shifts; confirm with office)",
      },
      {
        label: "Selection Process",
        value: "Readiness Test & parent-child interaction at campus",
      },
    ],
    docsTitle: "Documents Required at Admission",
    docs: [
      "Birth Certificate copy (age proof)",
      "Transfer Certificate (for Class I to X transfers)",
      "2 Passport-size photos of the student + 1 Family Photo",
      "Aadhaar / ID & previous mark sheet (if applicable)",
    ],
    note: "No online fee or payment is collected on this website. All admission formalities are completed at the School Office.",
  },
  or: {
    heading: "ନାମଲେଖା ସୂଚନା ଓ ଆବଶ୍ୟକୀୟ କାଗଜପତ୍ର",
    subtitle:
      "ଖୋର୍ଦ୍ଧା ଅଭିଭାବକମାନଙ୍କ ପାଇଁ ସଂକ୍ଷିପ୍ତ ସୂଚନା (Pre-Nursery ରୁ ଦଶମ ଶ୍ରେଣୀ • ସ୍ଥାପିତ ୧୯୯୪)",
    highlightsTitle: "ମୁଖ୍ୟ ନାମଲେଖା ବିବରଣୀ",
    highlights: [
      { label: "ଶ୍ରେଣୀ", value: "Pre-Nursery ରୁ ଦଶମ (Class X) — CBSE/NCERT" },
      {
        label: "ବୟସ ସୀମା (ଏପ୍ରିଲ ୧ ସୁଦ୍ଧା)",
        value: "୩+ Nursery • ୪+ LKG • ୫+ UKG / Std-I",
      },
      {
        label: "ବିଦ୍ୟାଳୟ ସମୟ",
        value: "ସକାଳ ୮:୦୦ ରୁ ଅପରାହ୍ଣ ୫:୦୦ (ଦୁଇଟି ଶିଫ୍ଟ; ଅଫିସରେ ପଚାରନ୍ତୁ)",
      },
      {
        label: "ନାମଲେଖା ପ୍ରକ୍ରିୟା",
        value: "Readiness Test ଏବଂ ବିଦ୍ୟାଳୟରେ ଅଭିଭାବକ-ଛାତ୍ର ସାକ୍ଷାତକାର",
      },
    ],
    docsTitle: "ନାମଲେଖା ସମୟରେ ଆବଶ୍ୟକୀୟ କାଗଜପତ୍ର",
    docs: [
      "ଜନ୍ମ ପ୍ରମାଣପତ୍ରର ନକଲ (Birth Certificate)",
      "Transfer Certificate (TC) — ପ୍ରଥମ ରୁ ଦଶମ ଶ୍ରେଣୀ ପାଇଁ",
      "ଛାତ୍ର/ଛାତ୍ରୀଙ୍କ ୨ଟି ପାସପୋର୍ଟ ଫଟୋ ଏବଂ ୧ଟି ପରିବାର ଫଟୋ",
      "ଆଧାର / ପରିଚୟ ପତ୍ର ଏବଂ ପୂର୍ବ ଶ୍ରେଣୀର ମାର୍କସିଟ୍ (ଯଦି ପ୍ରଯୁଜ୍ୟ)",
    ],
    note: "ଏହି ୱେବସାଇଟରେ କୌଣସି ଅନଲାଇନ୍ ଫି ନିଆଯାଏ ନାହିଁ | ସମସ୍ତ ନାମଲେଖା ପ୍ରକ୍ରିୟା ବିଦ୍ୟାଳୟ ଅଫିସରେ ସମ୍ପୂର୍ଣ୍ଣ ହୁଏ |",
  },
};

export function BilingualAdmissionSummary() {
  const [lang, setLang] = useState<Lang>("en");
  const t = CONTENT[lang];

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-col gap-4 border-b border-[#D8D0BE] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#2a2137] text-[#f29a1f]">
            <Languages className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading text-lg font-bold text-[#2a2137] sm:text-xl">
              {t.heading}
            </h2>
            <p className="mt-0.5 text-xs text-[#5e606b] sm:text-sm">
              {t.subtitle}
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Admission summary language"
          className="inline-flex w-full shrink-0 gap-1.5 rounded-xl border-2 border-[#c7c9d3] bg-[#D5E4F2] p-1.5 shadow-inner sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={lang === "en"}
            onClick={() => setLang("en")}
            className={`min-h-[40px] flex-1 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] cursor-pointer sm:flex-initial ${
              lang === "en"
                ? "border-2 border-[#f29a1f] bg-[#2a2137] text-white shadow-sm"
                : "border border-[#c7c9d3] bg-[#FDF9EE] text-[#2a2137] hover:bg-[#E8F1FA]"
            }`}
          >
            English
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={lang === "or"}
            onClick={() => setLang("or")}
            className={`min-h-[40px] flex-1 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] cursor-pointer sm:flex-initial ${
              lang === "or"
                ? "border-2 border-[#f29a1f] bg-[#2a2137] text-white shadow-sm"
                : "border border-[#c7c9d3] bg-[#FDF9EE] text-[#2a2137] hover:bg-[#E8F1FA]"
            }`}
          >
            ଓଡ଼ିଆ (Odia)
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#2a2137]">
            {t.highlightsTitle}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {t.highlights.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[#D8D0BE] bg-[#E8F1FA] p-3.5"
              >
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#c93418]">
                  {item.label}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#1e2130]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3 lg:col-span-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#2a2137]">
            {t.docsTitle}
          </h3>
          <ul className="space-y-2.5 rounded-xl border border-[#D8D0BE] bg-[#E8F1FA] p-4 text-sm text-[#1e2130]">
            {t.docs.map((doc) => (
              <li key={doc} className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#c93418]"
                  aria-hidden="true"
                />
                <span>{doc}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="mt-4 rounded-xl border border-[#D8D0BE] bg-[#DCEAF7] px-4 py-2.5 text-xs font-medium text-[#2a2137]">
        {t.note}
      </p>
    </Card>
  );
}
