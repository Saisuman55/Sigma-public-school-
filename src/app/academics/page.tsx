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
    <div className="bg-[#D5CDBE]">
      <PageBanner
        title="Academics & Curriculum (Pre-Nursery to Class X)"
        breadcrumb="Academics"
        subtitle="A progressive four-stage NEP/CBSE-aligned academic pathway from Pre-Nursery to Class X designed for strong fundamentals, inquiry, and Class X Board readiness."
      />

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
        {/* Interactive Stage Tabs */}
        <section>
          <AcademicsTabs />
        </section>

        {/* School Timings, Curriculum Overview & Official PDFs */}
        <Reveal>
          <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="p-6">
            <Clock className="h-5 w-5 text-[#1D4F91]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#1E2A3A]">
              School Timings
            </h2>
            <p className="mt-2 text-sm text-[#2B384A]">
              {settings.school_timings}
            </p>
          </Card>

          <Card className="p-6">
            <BookOpen className="h-5 w-5 text-[#1D4F91]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#1E2A3A]">
              NCERT &amp; Assessment
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#2B384A]">
              Continuous observation in Foundational years, followed by NCERT
              curriculum, periodic tests, projects, and term exams in Classes
              I–X.
            </p>
          </Card>

          <Card className="p-6">
            <Calendar className="h-5 w-5 text-[#1D4F91]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#1E2A3A]">
              Academic Calendar
            </h2>
            {hasSafeCalendarUrl ? (
              <a
                href={calendarUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#102B52] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4F91]"
              >
                <span>Download Calendar PDF</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : (
              <p className="mt-2 text-sm text-[#2B384A]">
                Pending upload by School Office.
              </p>
            )}
          </Card>

          <Card className="p-6">
            <FileText className="h-5 w-5 text-[#1D4F91]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#1E2A3A]">
              Annual School Report
            </h2>
            {hasSafeAnnualReportUrl ? (
              <a
                href={disclosure.annual_report_pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#102B52] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4F91]"
              >
                <span>Download Annual Report</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : (
              <p className="mt-2 text-sm text-[#2B384A]">
                Published before 15 Sept annually (Pending upload).
              </p>
            )}
          </Card>
        </section>
        </Reveal>

        <Reveal delayMs={100}>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-6">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#1E2A3A]">
              Admissions Open for Pre-Nursery to Class X
            </h2>
            <p className="mt-1 text-sm text-[#2B384A]">
              Have questions about class eligibility or subjects? Submit an
              admission enquiry.
            </p>
          </div>
          <Link
            href="/admissions"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4F91]"
          >
            <span>Enquire for Admission</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        </Reveal>
      </div>
    </div>
  );
}
