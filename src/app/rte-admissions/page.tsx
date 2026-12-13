import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink, FileCheck2, Info, ShieldCheck } from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { getSchoolSettings } from "@/lib/data";

export const metadata: Metadata = {
  title: "RTE Section 12(1)(c) Admissions Information",
  description:
    "Information on Right to Education (RTE) Act, 2009 Section 12(1)(c) admissions in Odisha via the official RTE Paradarshi portal.",
};

export const dynamic = "force-dynamic";

export default async function RteAdmissionsPage() {
  const settings = await getSchoolSettings();

  return (
    <div className="bg-[#D5CDBE] pb-16">
      <PageBanner
        title="RTE Act, 2009 — Section 12(1)(c) Information"
        breadcrumb="Admissions / RTE Information"
        subtitle="Official Odisha RTE Paradarshi Portal Guidance • Separate from General Admission Applications"
      />

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
        <div className="rounded-2xl border border-[#D9A441] bg-[#FAF8F4] p-6 text-sm leading-relaxed text-[#1E2A3A] shadow-xs">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#1D4F91]" aria-hidden="true" />
            <div className="space-y-2">
              <h2 className="font-heading text-lg font-bold text-[#102B52]">
                Important Distinction: Official Odisha RTE Portal vs. General Application
              </h2>
              <p>
                Admissions under <strong>Section 12(1)(c) of the RTE Act, 2009</strong>{" "}
                (25% reserved free seats at the entry-level class for eligible
                economically weaker and disadvantaged groups) in Odisha are{" "}
                <strong>conducted exclusively through the Government of Odisha&apos;s official RTE Paradarshi portal</strong>.
              </p>
              <p className="text-xs text-[#4A586E]">
                Sigma Public School does not conduct a separate private lottery for RTE
                seats. Submitting the general online admission form on this website does{" "}
                <strong>not</strong> constitute an RTE Section 12(1)(c) application.
                Parents seeking admission under RTE must apply directly on{" "}
                <a
                  href="https://rteparadarshi.odisha.gov.in/odisha"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#1D4F91] underline"
                >
                  rteparadarshi.odisha.gov.in/odisha
                </a>
                .
              </p>
            </div>
          </div>
        </div>

        <section className="rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] p-6 space-y-4 text-sm text-[#2B384A]">
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            1. Entry-Level Class, Seat Reservation &amp; Applicability
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Applicable Classes:</strong> Under Odisha RTE rules, 25% seat
              reservation applies at the school&apos;s entry-level class (Pre-Primary /
              Class I, as notified on the official RTE Paradarshi portal for the
              academic session, subject to the school&apos;s recognized category and
              statutory applicability).
            </li>
            <li>
              <strong>No Screening or Capitation Fee (Section 13):</strong> No
              admission test, parent interview, or capitation fee is permitted for
              Pre-Primary or Elementary admissions.
            </li>
            <li>
              <strong>Free Entitlement:</strong> Children allotted seats under Section
              12(1)(c) are entitled to free elementary education in accordance with
              Odisha School &amp; Mass Education Department norms.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] p-6 space-y-4 text-sm text-[#2B384A]">
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            2. Eligibility Criteria &amp; Required Supporting Documents
          </h2>
          <p>
            Eligibility, neighbourhood distance preference (typically within 1 km
            radius, extended if seats remain unfilled), and exact age cut-offs are
            governed by the active Government of Odisha School &amp; Mass Education
            Department notification for the academic session:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Disadvantaged Groups:</strong> Scheduled Caste (SC), Scheduled
              Tribe (ST), Socially &amp; Educationally Backward Classes (SEBC), or
              other notified vulnerable groups (with valid caste/category certificate).
            </li>
            <li>
              <strong>Economically Weaker Sections (EWS) &amp; CwSN:</strong> Valid
              income certificate / BPL / NFSA / KALIA / BSKY documentation, or
              disability certificate for Children with Special Needs (CwSN).
            </li>
            <li>
              <strong>Age &amp; Residence Proof:</strong> Child&apos;s Birth
              Certificate (or accepted age proof), parent/child residential address
              proof, and recent passport-size photograph.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] p-6 space-y-4 text-sm text-[#2B384A]">
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            3. Official Application, Selection &amp; Grievance Procedure
          </h2>
          <ol className="list-decimal pl-5 space-y-1.5">
            <li>
              Visit{" "}
              <a
                href="https://rteparadarshi.odisha.gov.in/odisha"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#1D4F91] underline"
              >
                https://rteparadarshi.odisha.gov.in/odisha
              </a>{" "}
              within the official Odisha RTE admission window.
            </li>
            <li>
              Register, upload the required certificates, and select preferred
              neighbourhood schools.
            </li>
            <li>
              Seat allotment is carried out centrally by the state via transparent
              online randomized lottery, followed by Block Education Officer (BEO) and
              school-level document scrutiny.
            </li>
            <li>
              <strong>Grievance Redressal:</strong> Parents with queries or grievances
              regarding RTE allotment or document verification may contact the School
              Office ({settings.phone || "see Contact page"}) or the concerned Block
              Education Officer (BEO) / District Education Officer (DEO), Khordha, or
              the grievance mechanism on the RTE Paradarshi portal.
            </li>
          </ol>

          <div className="pt-2 flex flex-wrap gap-3">
            <a
              href="https://rteparadarshi.odisha.gov.in/odisha"
              target="_blank"
              rel="noopener noreferrer"
              className="sps-btn sps-btn-primary inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#102B52] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1D4F91]"
            >
              <span>Open Official Odisha RTE Paradarshi Portal</span>
              <ExternalLink className="h-4 w-4 text-[#D9A441]" aria-hidden="true" />
            </a>

            <Link
              href="/admissions/apply"
              className="sps-btn inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#102B52] bg-white px-4 py-2.5 text-sm font-bold text-[#102B52] hover:bg-[#EFECE4]"
            >
              <FileCheck2 className="h-4 w-4 text-[#1D4F91]" aria-hidden="true" />
              <span>General Admission Form (Pre-Nursery – Class X)</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <div className="rounded-xl border border-[#B3AA96] bg-[#EFECE4] p-4 text-xs text-[#2B384A] flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#102B52]" aria-hidden="true" />
          <span>
            <strong>Management Confirmation Note:</strong> Exact RTE seat-matrix
            numbers and school-category applicability for Session{" "}
            {settings.active_academic_session || "2027-28"} are published in accordance
            with the School Management&apos;s recognition/affiliation records and the
            Government of Odisha School &amp; Mass Education Department&apos;s annual
            RTE Paradarshi notification.
          </span>
        </div>
      </div>
    </div>
  );
}
