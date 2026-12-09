import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  ExternalLink,
  FileText,
} from "lucide-react";
import { AcademicsTabs } from "@/components/AcademicsTabs";
import { PageBanner } from "@/components/PageBanner";
import { Reveal } from "@/components/Reveal";
import { Card } from "@/components/ui/card";
import { getDisclosureInfo, getSchoolSettings } from "@/lib/data";
import { isSafeLinkUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Academics (Pre-Nursery to Class X)",
  description:
    "Academic stages at Sigma Public School, Khordha: Foundational (Pre-Nursery to UKG), Preparatory (Classes I–V), Middle (Classes VI–VIII), and Secondary (Classes IX–X).",
};

export default async function AcademicsPage() {
  const [settings, disclosure] = await Promise.all([
    getSchoolSettings(),
    getDisclosureInfo(),
  ]);

  const calendarUrl =
    disclosure.academic_calendar_pdf_url || settings.academic_calendar_pdf_url;
  const hasSafeCalendarUrl = isSafeLinkUrl(calendarUrl);
  const hasSafeAnnualReportUrl = isSafeLinkUrl(
    disclosure.annual_report_pdf_url
  );

  return (
    <div className="bg-[#EFE3C8]">
      <PageBanner
        title="Academics & Curriculum (Pre-Nursery to Class X)"
        breadcrumb="Academics"
        subtitle="A progressive four-stage NEP/CBSE-aligned academic pathway from Pre-Nursery to Class X designed for strong fundamentals, inquiry, and Class X Board readiness."
      />

      {/* Band 1: Interactive Stage Tabs (Warm Ivory #F5ECD7) */}
      <section className="border-b border-[#CBBFA4] bg-[#F5ECD7] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <AcademicsTabs />
        </div>
      </section>

      {/* Band 2: School Timings, Curriculum Overview & Official PDFs (Cool Slate-Tint #CFE2F3) */}
      <section className="border-b border-[#CBBFA4] bg-[#CFE2F3] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <Card className="border-[#CBBFA4] bg-[#F5ECD7] p-6">
            <Clock className="h-5 w-5 text-[#c93418]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#1e2130]">
              School Timings
            </h2>
            <p className="mt-2 text-sm text-[#5e606b]">
              {settings.school_timings}
            </p>
          </Card>

          <Card className="border-[#CBBFA4] bg-[#F5ECD7] p-6">
            <BookOpen className="h-5 w-5 text-[#c93418]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#1e2130]">
              NCERT &amp; Assessment
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5e606b]">
              Continuous observation in Foundational years, followed by NCERT
              curriculum, periodic tests, projects, and term exams in Classes
              I–X.
            </p>
          </Card>

          <Card className="border-[#CBBFA4] bg-[#F5ECD7] p-6">
            <Calendar className="h-5 w-5 text-[#c93418]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#1e2130]">
              Academic Calendar
            </h2>
            {hasSafeCalendarUrl ? (
              <a
                href={calendarUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#2a2137] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#c93418]"
              >
                <span>Download Calendar PDF</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : (
              <p className="mt-2 text-sm text-[#5e606b]">
                Pending upload by School Office.
              </p>
            )}
          </Card>

          <Card className="border-[#CBBFA4] bg-[#F5ECD7] p-6">
            <FileText className="h-5 w-5 text-[#c93418]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#1e2130]">
              Annual School Report
            </h2>
            {hasSafeAnnualReportUrl ? (
              <a
                href={disclosure.annual_report_pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#2a2137] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#c93418]"
              >
                <span>Download Annual Report</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : (
              <p className="mt-2 text-sm text-[#5e606b]">
                Published before 15 Sept annually (Pending upload).
              </p>
            )}
          </Card>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Band 3: Admissions Enquiry CTA (Slate-Navy #4a3a5f) */}
      <section className="border-b border-[#f29a1f]/30 bg-[#4a3a5f] py-12 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div>
            <h2 className="font-heading text-xl font-bold">
              Admissions Open for Pre-Nursery to Class X
            </h2>
            <p className="mt-1 text-sm text-slate-200">
              Have questions about class eligibility or subjects? Submit an
              admission enquiry.
            </p>
          </div>
          <Link
            href="/admissions"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#f29a1f] px-5 py-2.5 text-sm font-bold text-[#2a2137] transition-colors hover:bg-[#e5b354] active:scale-[0.98]"
          >
            <span>Enquire for Admission</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
