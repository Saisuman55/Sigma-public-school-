import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  ExternalLink,
  GraduationCap,
  Layers,
  Sparkles,
} from "lucide-react";
import { getSchoolSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Academics (Pre-Nursery to Class X)",
  description:
    "Academic stages at Sigma Public School, Khordha: Foundational (Pre-Nursery to UKG), Preparatory (Classes I–V), Middle (Classes VI–VIII), and Secondary (Classes IX–X).",
};

const STAGES = [
  {
    name: "Foundational Stage",
    classes: "Pre-Nursery, Nursery, LKG & UKG",
    icon: Sparkles,
    focus:
      "Joyful, activity-based early childhood education focusing on language readiness, pre-numeracy, fine motor skills, music, and social habits.",
    subjects: [
      "English Readiness & Phonics",
      "Early Numeracy",
      "Environmental Awareness",
      "Art, Craft, Rhymes & Storytelling",
      "Motor & Play Activities",
    ],
  },
  {
    name: "Preparatory Stage",
    classes: "Classes I to V",
    icon: BookOpen,
    focus:
      "Strong foundational literacy and numeracy, curiosity-led discovery, and structured habit formation.",
    subjects: [
      "English",
      "Hindi / Odia",
      "Mathematics",
      "Environmental Studies (EVS)",
      "Computer Basics & General Knowledge",
      "Art Education & Physical Education",
    ],
  },
  {
    name: "Middle Stage",
    classes: "Classes VI to VIII",
    icon: Layers,
    focus:
      "Subject-specific conceptual depth, scientific inquiry, analytical writing, and project-based learning.",
    subjects: [
      "English",
      "Hindi / Odia / Sanskrit",
      "Mathematics",
      "Science (Physics, Chemistry, Biology)",
      "Social Science (History, Geography, Civics)",
      "Computer Science & Co-Scholastics",
    ],
  },
  {
    name: "Secondary Stage",
    classes: "Classes IX & X",
    icon: GraduationCap,
    focus:
      "Rigorous conceptual mastery, regular laboratory practicals, periodic assessments, and structured Class X Board readiness.",
    subjects: [
      "English Language & Literature",
      "Second Language (Hindi / Odia / Sanskrit)",
      "Mathematics",
      "Science (with Practicals)",
      "Social Science",
      "Information Technology / Skill Subject (as applicable)",
    ],
  },
];

export default async function AcademicsPage() {
  const settings = await getSchoolSettings();

  return (
    <div className="bg-white">
      <section className="bg-[#102B52] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#D9A441]">
            Pre-Nursery to Class X Only
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">
            Academics &amp; Curriculum
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
            A progressive four-stage academic pathway from Pre-Nursery to Class
            X designed to build strong fundamentals, critical thinking, and
            board readiness.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
        {/* Stage Cards */}
        <section className="grid gap-6 md:grid-cols-2">
          {STAGES.map((stage) => {
            const Icon = stage.icon;
            return (
              <div
                key={stage.name}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#D9A441]">
                      {stage.classes}
                    </p>
                    <h2 className="mt-1 font-heading text-xl font-bold text-[#102B52]">
                      {stage.name}
                    </h2>
                  </div>
                  <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#102B52]/5 text-[#102B52]">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {stage.focus}
                </p>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Core Subjects &amp; Learning Areas
                  </p>
                  <ul className="mt-2.5 flex flex-wrap gap-2">
                    {stage.subjects.map((sub) => (
                      <li
                        key={sub}
                        className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-slate-700"
                      >
                        {sub}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </section>

        {/* School Timings, Assessment & Calendar */}
        <section className="grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6">
            <Clock className="h-5 w-5 text-[#1D4F91]" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#102B52]">
              School Timings
            </h2>
            <p className="mt-2 text-sm text-slate-700">
              {settings.school_timings}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6">
            <BookOpen className="h-5 w-5 text-[#1D4F91]" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#102B52]">
              Assessment Approach
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Continuous observation in Foundational years, followed by
              periodic tests, notebooks/project evaluations, and term
              assessments in Classes I–X.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6">
            <Calendar className="h-5 w-5 text-[#1D4F91]" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#102B52]">
              Annual Academic Calendar
            </h2>
            {settings.academic_calendar_pdf_url ? (
              <a
                href={settings.academic_calendar_pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#102B52] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4F91]"
              >
                <span>Download Academic Calendar PDF</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                Pending upload by School Office.
              </p>
            )}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-6">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#102B52]">
              Admissions Open for Pre-Nursery to Class X
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Have questions about class eligibility or subjects? Submit an
              admission enquiry.
            </p>
          </div>
          <Link
            href="/admissions"
            className="inline-flex items-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4F91]"
          >
            <span>Enquire for Admission</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
