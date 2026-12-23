"use client";

import { useMemo, useState } from "react";
import { ArrowDown, CalendarCheck, Languages, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { AllowedClass } from "@/lib/types";

type Lang = "en" | "or";

interface AgeResult {
  years: number;
  months: number;
  recommendedClass: AllowedClass | null;
  secondaryClass?: AllowedClass;
  status: "too-young" | "eligible" | "above-range";
}

function calculateAgeOnApril1(
  dobStr: string,
  aprilYear: number
): AgeResult | "future" | null {
  if (!dobStr) return null;
  const parts = dobStr.split("-").map(Number);
  if (parts.length !== 3) return null;
  const [y, m, d] = parts;
  if (!y || !m || !d) return null;

  const birthDate = new Date(y, m - 1, d);
  if (Number.isNaN(birthDate.getTime())) return null;

  const cutoff = new Date(aprilYear, 3, 1); // 1st April
  if (birthDate > cutoff) return "future";

  let years = aprilYear - y;
  let months = 4 - m;
  if (1 < d) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years < 2) {
    return { years, months, recommendedClass: null, status: "too-young" };
  }

  const classByYears: Record<number, AllowedClass> = {
    2: "Pre-Nursery",
    3: "Nursery",
    4: "LKG",
    5: "UKG",
    6: "Class I",
    7: "Class II",
    8: "Class III",
    9: "Class IV",
    10: "Class V",
    11: "Class VI",
    12: "Class VII",
    13: "Class VIII",
    14: "Class IX",
    15: "Class X",
  };

  const recommendedClass = classByYears[years] ?? null;
  if (!recommendedClass) {
    return { years, months, recommendedClass: null, status: "above-range" };
  }

  return {
    years,
    months,
    recommendedClass,
    secondaryClass: years === 5 ? "Class I" : undefined,
    status: "eligible",
  };
}

const COPY: Record<
  Lang,
  {
    title: string;
    subtitle: string;
    dobLabel: string;
    sessionLabel: string;
    ageAsOn: string;
    yearsLabel: string;
    monthsLabel: string;
    recommendedLabel: string;
    fivePlusNote: string;
    prefillBtn: string;
    prefillAltBtn: string;
    tooYoungMsg: string;
    aboveRangeMsg: string;
    futureMsg: string;
    emptyHint: string;
    readinessNote: string;
  }
> = {
  en: {
    title: "Age Eligibility & Class Checker",
    subtitle:
      "Check your child's recommended class using the 1st April age rule (3+ Nursery • 4+ LKG • 5+ UKG / Class I).",
    dobLabel: "Child's Date of Birth",
    sessionLabel: "Admission Year (as on 1st April)",
    ageAsOn: "Age on 1st April",
    yearsLabel: "yrs",
    monthsLabel: "mos",
    recommendedLabel: "Recommended Class",
    fivePlusNote: "5+ children may apply for UKG or Class I based on readiness.",
    prefillBtn: "Enquire for",
    prefillAltBtn: "Or Enquire for Class I",
    tooYoungMsg:
      "Child is under 2 years as on 1st April. Pre-Nursery admissions typically begin at 2+ years; please contact the School Office for guidance.",
    aboveRangeMsg:
      "Sigma Public School offers classes strictly from Pre-Nursery to Class X. Please contact the School Office for any special queries.",
    futureMsg:
      "Date of birth cannot be after the selected 1st April admission date.",
    emptyHint:
      "Select your child's date of birth above to see the recommended class.",
    readinessNote:
      "Final placement includes a child-friendly Readiness Test & campus interaction.",
  },
  or: {
    title: "ବୟସ ଯୋଗ୍ୟତା ଓ ଶ୍ରେଣୀ ଯାଞ୍ଚକର୍ତ୍ତା",
    subtitle:
      "ଏପ୍ରିଲ ୧ ବୟସ ନିୟମ ଅନୁଯାୟୀ ଉପଯୁକ୍ତ ଶ୍ରେଣୀ ଦେଖନ୍ତୁ (୩+ Nursery • ୪+ LKG • ୫+ UKG / Class I) ।",
    dobLabel: "ଶିଶୁର ଜନ୍ମ ତାରିଖ",
    sessionLabel: "ନାମଲେଖା ବର୍ଷ (ଏପ୍ରିଲ ୧ ସୁଦ୍ଧା)",
    ageAsOn: "ଏପ୍ରିଲ ୧ ସୁଦ୍ଧା ବୟସ",
    yearsLabel: "ବର୍ଷ",
    monthsLabel: "ମାସ",
    recommendedLabel: "ପରାମର୍ଶିତ ଶ୍ରେଣୀ",
    fivePlusNote:
      "୫+ ବର୍ଷର ଶିଶୁ ପ୍ରସ୍ତୁତି ଅନୁଯାୟୀ UKG କିମ୍ବା Class I ପାଇଁ ଆବେଦନ କରିପାରିବେ ।",
    prefillBtn: "ଏହି ଶ୍ରେଣୀ ପାଇଁ ପଚାରନ୍ତୁ:",
    prefillAltBtn: "କିମ୍ବା Class I ପାଇଁ ପଚାରନ୍ତୁ",
    tooYoungMsg:
      "ଏପ୍ରିଲ ୧ ସୁଦ୍ଧା ବୟସ ୨ ବର୍ଷରୁ କମ୍ ଅଟେ । Pre-Nursery ସାଧାରଣତଃ ୨+ ବର୍ଷରୁ ଆରମ୍ଭ ହୁଏ; ଦୟାକରି ବିଦ୍ୟାଳୟ ଅଫିସ ସହ ଯୋଗାଯୋଗ କରନ୍ତୁ ।",
    aboveRangeMsg:
      "ସିଗମା ପବ୍ଲିକ୍ ସ୍କୁଲରେ Pre-Nursery ରୁ ଦଶମ ଶ୍ରେଣୀ (Class X) ପର୍ଯ୍ୟନ୍ତ ଶିକ୍ଷାଦାନ କରାଯାଏ ।",
    futureMsg: "ଜନ୍ମ ତାରିଖ ନିର୍ବାଚିତ ଏପ୍ରିଲ ୧ ତାରିଖ ପରେ ହୋଇପାରିବ ନାହିଁ ।",
    emptyHint:
      "ଉପଯୁକ୍ତ ଶ୍ରେଣୀ ଜାଣିବା ପାଇଁ ଉପରେ ଶିଶୁର ଜନ୍ମ ତାରିଖ ବାଛନ୍ତୁ ।",
    readinessNote:
      "ଚୂଡ଼ାନ୍ତ ନାମଲେଖା ପୂର୍ବରୁ ବିଦ୍ୟାଳୟରେ ଶିଶୁ-ଅନୁକୂଳ Readiness Test ଓ ସାକ୍ଷାତକାର ହୁଏ ।",
  },
};

export function AgeEligibilityChecker() {
  const [lang, setLang] = useState<Lang>("en");
  const [dob, setDob] = useState("");

  const sessionYears = useMemo(() => {
    const now = new Date();
    const base = now.getMonth() >= 4 ? now.getFullYear() + 1 : now.getFullYear();
    return [base, base + 1];
  }, []);

  const [aprilYear, setAprilYear] = useState<number>(() => {
    const now = new Date();
    return now.getMonth() >= 4 ? now.getFullYear() + 1 : now.getFullYear();
  });

  const t = COPY[lang];
  const result = useMemo(
    () => calculateAgeOnApril1(dob, aprilYear),
    [dob, aprilYear]
  );

  function selectClassAndScroll(className: AllowedClass) {
    window.dispatchEvent(
      new CustomEvent("sps:select-class", { detail: className })
    );
    const formEl = document.getElementById("enquiry-form");
    if (formEl) {
      formEl.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.location.href = "/admissions/enquiry";
    }
  }

  return (
    <Card className="border-[#B3AA96] bg-[#FAF8F4] p-5 sm:p-6">
      <div className="flex flex-col gap-4 border-b border-[#DBD5C9] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#102B52] text-[#D9A441]">
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading text-lg font-bold text-[#102B52] sm:text-xl">
              {t.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#2B384A] sm:text-sm">
              {t.subtitle}
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Age checker language"
          className="inline-flex w-full shrink-0 gap-1.5 rounded-xl border-2 border-[#9E947E] bg-[#C9C0AE] p-1.5 shadow-inner sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={lang === "en"}
            onClick={() => setLang("en")}
            className={`min-h-[40px] flex-1 cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] sm:flex-initial ${
              lang === "en"
                ? "border-2 border-[#D9A441] bg-[#102B52] text-white shadow-sm"
                : "border border-[#9E947E] bg-[#E4DDD0] text-[#102B52] hover:bg-[#D4CCB9]"
            }`}
          >
            English
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={lang === "or"}
            onClick={() => setLang("or")}
            className={`inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] sm:flex-initial ${
              lang === "or"
                ? "border-2 border-[#D9A441] bg-[#102B52] text-white shadow-sm"
                : "border border-[#9E947E] bg-[#E4DDD0] text-[#102B52] hover:bg-[#D4CCB9]"
            }`}
          >
            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ଓଡ଼ିଆ</span>
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-4">
          <label
            htmlFor="age-checker-dob"
            className="block text-xs font-bold uppercase tracking-wider text-[#102B52]"
          >
            {t.dobLabel}
          </label>
          <input
            id="age-checker-dob"
            type="date"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#B3AA96] bg-white px-3.5 py-2 text-base text-[#102B52] focus:border-[#1D4F91] focus:outline-none sm:text-sm"
          />
        </div>

        <div className="lg:col-span-3">
          <label
            htmlFor="age-checker-session"
            className="block text-xs font-bold uppercase tracking-wider text-[#102B52]"
          >
            {t.sessionLabel}
          </label>
          <select
            id="age-checker-session"
            value={aprilYear}
            onChange={(e) => setAprilYear(Number(e.target.value))}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#B3AA96] bg-white px-3.5 py-2 text-base text-[#102B52] focus:border-[#1D4F91] focus:outline-none sm:text-sm"
          >
            {sessionYears.map((yr) => (
              <option key={yr} value={yr}>
                1 April {yr} ({yr}–{String(yr + 1).slice(-2)})
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2 lg:col-span-5">
          {!result && (
            <div className="rounded-xl border border-dashed border-[#B3AA96] bg-[#E4DDD0]/60 px-4 py-3 text-xs font-medium text-[#2B384A]">
              {t.emptyHint}
            </div>
          )}

          {result === "future" && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
              {t.futureMsg}
            </div>
          )}

          {result && result !== "future" && result.status === "too-young" && (
            <div className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] px-4 py-3 text-xs leading-relaxed text-[#2B384A]">
              {t.tooYoungMsg}
            </div>
          )}

          {result && result !== "future" && result.status === "above-range" && (
            <div className="rounded-xl border border-[#B3AA96] bg-[#E4DDD0] px-4 py-3 text-xs leading-relaxed text-[#2B384A]">
              {t.aboveRangeMsg}
            </div>
          )}

          {result &&
            result !== "future" &&
            result.status === "eligible" &&
            result.recommendedClass && (
              <div className="rounded-xl border border-[#D9A441] bg-[#E4DDD0] p-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#2B384A]">
                    {t.ageAsOn} {aprilYear}:{" "}
                    <strong className="text-[#102B52]">
                      {result.years} {t.yearsLabel} {result.months}{" "}
                      {t.monthsLabel}
                    </strong>
                  </span>
                  <Badge variant="gold">
                    <Sparkles className="mr-1 h-3 w-3" aria-hidden="true" />
                    {t.recommendedLabel}: {result.recommendedClass}
                    {result.secondaryClass ? ` / ${result.secondaryClass}` : ""}
                  </Badge>
                </div>

                {result.secondaryClass && (
                  <p className="mt-1.5 text-[11px] font-medium text-[#2B384A]">
                    {t.fivePlusNote}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      selectClassAndScroll(result.recommendedClass!)
                    }
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#0B1F3D] bg-[#102B52] px-4 py-2 text-xs font-bold text-white shadow-sm transition-[background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-[#1D4F91] hover:bg-[#1D4F91] active:scale-[0.98]"
                  >
                    <span>
                      {t.prefillBtn} {result.recommendedClass}
                    </span>
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  {result.secondaryClass && (
                    <button
                      type="button"
                      onClick={() =>
                        selectClassAndScroll(result.secondaryClass!)
                      }
                      className="sps-btn inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#102B52] bg-[#FAF8F4] px-3.5 py-2 text-xs font-bold text-[#102B52] hover:bg-[#D4CCB9]"
                    >
                      <span>{t.prefillAltBtn}</span>
                    </button>
                  )}
                </div>

                <p className="mt-2.5 text-[11px] text-[#2B384A]">
                  {t.readinessNote}
                </p>
              </div>
            )}
        </div>
      </div>
    </Card>
  );
}
