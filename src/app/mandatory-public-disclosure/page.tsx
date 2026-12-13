import type { Metadata } from "next";
import { Clock, ExternalLink, PlayCircle } from "lucide-react";
import { FeeStructureTable } from "@/components/FeeStructureTable";
import { PageBanner } from "@/components/PageBanner";
import { PrintDisclosureButton } from "@/components/PrintDisclosureButton";
import { getDisclosureInfo, getSchoolSettings } from "@/lib/data";
import { isSafeLinkUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mandatory Public Disclosure (CBSE Appendix-IX)",
  description:
    "Official CBSE Circular 01/2026 & Revised Appendix-IX Mandatory Public Disclosure for Sigma Public School, Khordha, Odisha (Pre-Nursery to Class X).",
};

function PdfLinkCell({ url, label = "View PDF" }: { url: string; label?: string }) {
  if (isSafeLinkUrl(url)) {
    return (
      <a
        href={url.trim()}
        target="_blank"
        rel="noopener noreferrer"
        className="sps-btn group inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#102B52] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4F91]"
      >
        <span>{label}</span>
        <ExternalLink
          className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      </a>
    );
  }

  return (
    <span className="inline-flex items-center rounded-md bg-[#D4CCB9] px-2.5 py-1 text-xs font-medium text-[#2B384A]">
      Pending Upload
    </span>
  );
}

export default async function MandatoryPublicDisclosurePage() {
  const [disclosure, settings] = await Promise.all([
    getDisclosureInfo(),
    getSchoolSettings(),
  ]);

  const calendarUrl =
    disclosure.academic_calendar_pdf_url || settings.academic_calendar_pdf_url;
  const hasSafeYoutubeUrl = isSafeLinkUrl(disclosure.inspection_youtube_url);

  const parsedUpdatedAt = disclosure.updated_at
    ? new Date(disclosure.updated_at)
    : null;
  const lastUpdated =
    parsedUpdatedAt && !Number.isNaN(parsedUpdatedAt.getTime())
      ? new Intl.DateTimeFormat("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }).format(parsedUpdatedAt)
      : "To be updated by School Office";

  const jumpLinks = [
    { id: "section-a", label: "A. General Information" },
    { id: "section-b", label: "B. Documents & Info" },
    { id: "section-c", label: "C. Result & Academics" },
    { id: "section-d", label: "D. Staff (Teaching)" },
    { id: "section-e", label: "E. Infrastructure" },
  ];

  return (
    <div className="bg-[#D5CDBE]">
      <PageBanner
        title="Mandatory Public Disclosure (CBSE Appendix-IX)"
        breadcrumb="Mandatory Public Disclosure"
        subtitle={`${settings.school_name}, ${settings.location_label} • Est. ${settings.established_year} • Pre-Nursery to Class X`}
      >
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <PrintDisclosureButton />
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <Clock className="h-3.5 w-3.5 text-[#D9A441]" aria-hidden="true" />
            <span>Last Updated: {lastUpdated}</span>
          </p>
        </div>
      </PageBanner>

      {/* Sticky Jump Navigation */}
      <nav
        aria-label="Disclosure sections"
        className="no-print sticky top-[var(--site-header-height,156px)] z-30 border-b border-[#B3AA96] bg-[#C9D3E0]/95 backdrop-blur-sm lg:top-[var(--site-header-height,131px)]"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-3 sm:px-6 lg:px-8">
          {jumpLinks.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              className="sps-btn inline-flex min-h-11 shrink-0 whitespace-nowrap items-center rounded-xl border-2 border-[#9E947E] bg-[#E4DDD0] px-4 py-2 text-xs font-bold text-[#102B52] shadow-xs hover:border-[#102B52] hover:bg-[#102B52] hover:text-white hover:shadow-sm"
            >
              {link.label}
            </a>
          ))}
        </div>
      </nav>

      <div className="animate-fade-up mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        {/* SECTION A */}
        <section
          id="section-a"
          className="scroll-mt-[calc(var(--site-header-height,156px)+4.5rem)] rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-4 sm:p-6 lg:scroll-mt-[calc(var(--site-header-height,131px)+4.5rem)]"
        >
          <h2 className="font-heading text-xl font-bold text-[#1E2A3A]">
            A. General Information
          </h2>
          <p className="mt-1 text-xs font-medium text-[#2B384A]">
            Recognition Note: State NOC Approved / COR No. 13266 (Education Dept., Odisha) • Managed by Sigma Group of Association, Khordha
          </p>
          <p className="no-print mt-3 text-[11px] font-medium text-[#2B384A]/80 sm:hidden">
            Swipe horizontally to view full table -&gt;
          </p>
          <div className="mt-2 overflow-x-auto rounded-xl border border-[#B3AA96] sm:mt-4" tabIndex={0}>
            <table className="w-full min-w-[560px] border-collapse text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-[#B3AA96] bg-[#C2CEE0] text-xs font-semibold text-[#102B52]">
                  <th className="w-16 px-3 py-2.5 sm:px-4 sm:py-3">Sl. No.</th>
                  <th className="w-1/3 px-3 py-2.5 sm:px-4 sm:py-3">Information</th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B3AA96] [&>tr>td]:px-3 [&>tr>td]:py-2.5 sm:[&>tr>td]:px-4 sm:[&>tr>td]:py-3 [&>tr:nth-child(even)]:bg-[#D4CCB9]/65">
                <tr>
                  <td className="px-4 py-3 font-medium">1</td>
                  <td className="px-4 py-3 font-medium text-slate-700">
                    Name of the School
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#102B52]">
                    {settings.school_name}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">2</td>
                  <td className="px-4 py-3 font-medium text-slate-700">
                    Affiliation No. (If applicable)
                  </td>
                  <td className="px-4 py-3">{disclosure.affiliation_no}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">3</td>
                  <td className="px-4 py-3 font-medium text-slate-700">
                    School Code (If applicable)
                  </td>
                  <td className="px-4 py-3">{disclosure.school_code}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">4</td>
                  <td className="px-4 py-3 font-medium text-slate-700">
                    Complete Address with PIN Code
                  </td>
                  <td className="px-4 py-3">{disclosure.complete_address}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">5</td>
                  <td className="px-4 py-3 font-medium text-slate-700">
                    Principal Name &amp; Qualification
                  </td>
                  <td className="px-4 py-3">
                    {disclosure.principal_name_qualification}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">6</td>
                  <td className="px-4 py-3 font-medium text-slate-700">
                    School Email ID
                  </td>
                  <td className="break-all px-4 py-3">
                    {disclosure.school_email}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">7</td>
                  <td className="px-4 py-3 font-medium text-slate-700">
                    Contact Details (Landline / Mobile)
                  </td>
                  <td className="px-4 py-3">{disclosure.contact_details}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">8</td>
                  <td className="px-4 py-3 font-medium text-slate-700">
                    Classes Offered
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#102B52]">
                    Pre-Nursery to Class X
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION B */}
        <section
          id="section-b"
          className="scroll-mt-[calc(var(--site-header-height,156px)+4.5rem)] rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-4 sm:p-6 lg:scroll-mt-[calc(var(--site-header-height,131px)+4.5rem)]"
        >
          <h2 className="font-heading text-xl font-bold text-[#1E2A3A]">
            B. Documents and Information (Self-Attested PDFs)
          </h2>
          <p className="mt-1 text-xs text-[#2B384A]">
            All uploaded documents are self-attested by School Management &amp;
            Principal and hosted directly on secure school storage.
          </p>
          <p className="no-print mt-3 text-[11px] font-medium text-[#2B384A]/80 sm:hidden">
            Swipe horizontally to view full table -&gt;
          </p>
          <div className="mt-2 overflow-x-auto rounded-xl border border-[#B3AA96] sm:mt-4" tabIndex={0}>
            <table className="w-full min-w-[680px] border-collapse text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-[#B3AA96] bg-[#C2CEE0] text-xs font-semibold text-[#102B52]">
                  <th className="w-16 px-3 py-2.5 sm:px-4 sm:py-3">Sl. No.</th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3">Document Name</th>
                  <th className="w-48 px-3 py-2.5 sm:px-4 sm:py-3">Issuing Authority</th>
                  <th className="w-36 px-3 py-2.5 sm:px-4 sm:py-3">Valid Until</th>
                  <th className="w-40 px-3 py-2.5 sm:px-4 sm:py-3">Document Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B3AA96] [&>tr>td]:px-3 [&>tr>td]:py-2.5 sm:[&>tr>td]:px-4 sm:[&>tr>td]:py-3 [&>tr:nth-child(even)]:bg-[#D4CCB9]/65">
                {disclosure.section_b_documents.map((doc, idx) => (
                  <tr key={doc.key || idx}>
                    <td className="px-4 py-3 font-medium">{idx + 1}</td>
                    <td className="px-4 py-3 text-slate-700">{doc.title}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {doc.issuing_authority || "Competent Authority"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{doc.validity}</td>
                    <td className="px-4 py-3">
                      {doc.status === "NOT_APPLICABLE" ? (
                        <span className="inline-flex items-center rounded-md bg-[#D4CCB9] px-2.5 py-1 text-xs font-medium text-[#2B384A]">
                          Not Applicable
                        </span>
                      ) : (
                        <PdfLinkCell url={doc.pdf_url} label="View PDF" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION C */}
        <section
          id="section-c"
          className="scroll-mt-[calc(var(--site-header-height,156px)+4.5rem)] rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-4 sm:p-6 lg:scroll-mt-[calc(var(--site-header-height,131px)+4.5rem)]"
        >
          <h2 className="font-heading text-xl font-bold text-[#1E2A3A]">
            C. Result and Academics (Up to Class X)
          </h2>
          <p className="no-print mt-3 text-[11px] font-medium text-[#2B384A]/80 sm:hidden">
            Swipe horizontally to view full table -&gt;
          </p>
          <div className="mt-2 overflow-x-auto rounded-xl border border-[#B3AA96] sm:mt-4" tabIndex={0}>
            <table className="w-full min-w-[540px] border-collapse text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-[#B3AA96] bg-[#C2CEE0] text-xs font-semibold text-[#102B52]">
                  <th className="w-16 px-3 py-2.5 sm:px-4 sm:py-3">Sl. No.</th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3">Documents / Information</th>
                  <th className="w-44 px-3 py-2.5 sm:px-4 sm:py-3">Document Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B3AA96] [&>tr>td]:px-3 [&>tr>td]:py-2.5 sm:[&>tr>td]:px-4 sm:[&>tr>td]:py-3 [&>tr:nth-child(even)]:bg-[#D4CCB9]/65">
                <tr>
                  <td className="px-4 py-3 font-medium">1</td>
                  <td className="px-4 py-3 text-slate-700">
                    Fee Structure of the School (Current Session, Pre-Nursery to
                    Class X)
                  </td>
                  <td className="px-4 py-3">
                    <PdfLinkCell url={disclosure.fee_structure_pdf_url} />
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">2</td>
                  <td className="px-4 py-3 text-slate-700">
                    Annual Academic Calendar
                  </td>
                  <td className="px-4 py-3">
                    <PdfLinkCell url={calendarUrl} />
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">3</td>
                  <td className="px-4 py-3 text-slate-700">
                    List of School Management Committee (SMC)
                  </td>
                  <td className="px-4 py-3">
                    <PdfLinkCell url={disclosure.smc_list_pdf_url} />
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">4</td>
                  <td className="px-4 py-3 text-slate-700">
                    List of Parents Teachers Association (PTA) Members
                  </td>
                  <td className="px-4 py-3">
                    <PdfLinkCell url={disclosure.pta_list_pdf_url} />
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">5</td>
                  <td className="px-4 py-3 text-slate-700">
                    Annual School Report (CBSE Clause 14.5)
                  </td>
                  <td className="px-4 py-3">
                    <PdfLinkCell url={disclosure.annual_report_pdf_url} />
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">6</td>
                  <td className="px-4 py-3 text-slate-700">
                    Last Three-Year Result of the Board Examination (Class X)
                  </td>
                  <td className="px-4 py-3">
                    <PdfLinkCell
                      url={disclosure.last_three_year_result_pdf_url}
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-8">
            <FeeStructureTable id="fee-structure" />
          </div>

          <h3 className="mt-8 font-heading text-base font-bold text-[#1E2A3A]">
            Result Class: X (Last 3 Years)
          </h3>
          <p className="no-print mt-2 text-[11px] font-medium text-[#2B384A]/80 sm:hidden">
            Swipe horizontally to view full table -&gt;
          </p>
          <div className="mt-2 overflow-x-auto rounded-xl border border-[#B3AA96] sm:mt-3" tabIndex={0}>
            <table className="w-full min-w-[600px] border-collapse text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-[#B3AA96] bg-[#C2CEE0] text-xs font-semibold text-[#102B52]">
                  <th className="w-16 px-3 py-2.5 sm:px-4 sm:py-3">Sl. No.</th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3">Year</th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3">No. of Registered Students</th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3">No. of Students Passed</th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3">Pass Percentage</th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B3AA96] [&>tr>td]:px-3 [&>tr>td]:py-2.5 sm:[&>tr>td]:px-4 sm:[&>tr>td]:py-3 [&>tr:nth-child(even)]:bg-[#D4CCB9]/65">
                {disclosure.class_x_results.length > 0 ? (
                  disclosure.class_x_results.map((row, idx) => (
                    <tr key={`${row.year}-${idx}`}>
                      <td className="px-4 py-3 font-medium">{idx + 1}</td>
                      <td className="px-4 py-3 font-semibold text-[#102B52]">
                        {row.year}
                      </td>
                      <td className="px-4 py-3">{row.registered}</td>
                      <td className="px-4 py-3">{row.passed}</td>
                      <td className="px-4 py-3">{row.pass_percentage}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {row.remarks || "—"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-6 text-center text-sm text-[#2B384A]"
                    >
                      <p className="font-semibold text-[#102B52]">
                        Verified School Record: 2022 &amp; 2023 Class X 100% Pass Result
                      </p>
                      <p className="mt-1 text-xs text-[#2B384A]">
                        Year-wise registered and passed student counts to be
                        updated by School Office.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION D */}
        <section
          id="section-d"
          className="scroll-mt-[calc(var(--site-header-height,156px)+4.5rem)] rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-4 sm:p-6 lg:scroll-mt-[calc(var(--site-header-height,131px)+4.5rem)]"
        >
          <h2 className="font-heading text-xl font-bold text-[#1E2A3A]">
            D. Staff (Teaching — Pre-Nursery to Class X)
          </h2>
          <p className="no-print mt-3 text-[11px] font-medium text-[#2B384A]/80 sm:hidden">
            Swipe horizontally to view full table -&gt;
          </p>
          <div className="mt-2 overflow-x-auto rounded-xl border border-[#B3AA96] sm:mt-4" tabIndex={0}>
            <table className="w-full min-w-[540px] border-collapse text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-[#B3AA96] bg-[#C2CEE0] text-xs font-semibold text-[#102B52]">
                  <th className="w-16 px-3 py-2.5 sm:px-4 sm:py-3">Sl. No.</th>
                  <th className="w-1/2 px-3 py-2.5 sm:px-4 sm:py-3">Information</th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B3AA96] [&>tr>td]:px-3 [&>tr>td]:py-2.5 sm:[&>tr>td]:px-4 sm:[&>tr>td]:py-3 [&>tr:nth-child(even)]:bg-[#D4CCB9]/65">
                <tr>
                  <td className="px-4 py-3 font-medium">1</td>
                  <td className="px-4 py-3 text-slate-700">Principal</td>
                  <td className="px-4 py-3 font-medium">
                    {disclosure.principal_name_qualification}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">2</td>
                  <td className="px-4 py-3 text-slate-700">
                    Vice Principal / Headmistress (If applicable)
                  </td>
                  <td className="px-4 py-3">{disclosure.vice_principal}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">3</td>
                  <td className="px-4 py-3 text-slate-700">
                    Total No. of Teachers
                  </td>
                  <td className="px-4 py-3">{disclosure.total_teachers}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">3a</td>
                  <td className="px-4 py-3 text-slate-700">
                    Trained Graduate Teachers (TGT)
                  </td>
                  <td className="px-4 py-3">{disclosure.tgt_count}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">3b</td>
                  <td className="px-4 py-3 text-slate-700">
                    Primary Teachers (PRT)
                  </td>
                  <td className="px-4 py-3">{disclosure.prt_count}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">3c</td>
                  <td className="px-4 py-3 text-slate-700">
                    Pre-Primary / Nursery Trained Teachers (NTT)
                  </td>
                  <td className="px-4 py-3">
                    {disclosure.ntt_preprimary_count}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">4</td>
                  <td className="px-4 py-3 text-slate-700">
                    Teaching Staff Qualification List (Name, Designation,
                    Qualification ONLY)
                  </td>
                  <td className="px-4 py-3">
                    <PdfLinkCell url={disclosure.staff_qualification_pdf_url} />
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">5</td>
                  <td className="px-4 py-3 text-slate-700">
                    Teachers–Section Ratio (Clause 5.4 benchmark: 1.5:1)
                  </td>
                  <td className="px-4 py-3">
                    {disclosure.teacher_section_ratio}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">6</td>
                  <td className="px-4 py-3 text-slate-700">
                    Details of Special Educator
                  </td>
                  <td className="px-4 py-3">{disclosure.special_educator}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">7</td>
                  <td className="px-4 py-3 text-slate-700">
                    Details of Counsellor and Wellness Teacher
                  </td>
                  <td className="px-4 py-3">
                    {disclosure.counsellor_wellness_teacher}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* SECTION E */}
        <section
          id="section-e"
          className="scroll-mt-[calc(var(--site-header-height,156px)+4.5rem)] rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-4 sm:p-6 lg:scroll-mt-[calc(var(--site-header-height,131px)+4.5rem)]"
        >
          <h2 className="font-heading text-xl font-bold text-[#1E2A3A]">
            E. School Infrastructure
          </h2>
          <p className="no-print mt-3 text-[11px] font-medium text-[#2B384A]/80 sm:hidden">
            Swipe horizontally to view full table -&gt;
          </p>
          <div className="mt-2 overflow-x-auto rounded-xl border border-[#B3AA96] sm:mt-4" tabIndex={0}>
            <table className="w-full min-w-[540px] border-collapse text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-[#B3AA96] bg-[#C2CEE0] text-xs font-semibold text-[#102B52]">
                  <th className="w-16 px-3 py-2.5 sm:px-4 sm:py-3">Sl. No.</th>
                  <th className="w-1/2 px-3 py-2.5 sm:px-4 sm:py-3">Information</th>
                  <th className="px-3 py-2.5 sm:px-4 sm:py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B3AA96] [&>tr>td]:px-3 [&>tr>td]:py-2.5 sm:[&>tr>td]:px-4 sm:[&>tr>td]:py-3 [&>tr:nth-child(even)]:bg-[#D4CCB9]/65">
                <tr>
                  <td className="px-4 py-3 font-medium">1</td>
                  <td className="px-4 py-3 text-slate-700">
                    Total Campus Area of the School (in sq. mtr)
                  </td>
                  <td className="px-4 py-3">{disclosure.campus_area_sqm}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">2</td>
                  <td className="px-4 py-3 text-slate-700">
                    No. and Size of the Class Rooms (in sq. mtr)
                  </td>
                  <td className="px-4 py-3">
                    {disclosure.classrooms_count_size}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">3</td>
                  <td className="px-4 py-3 text-slate-700">
                    No. and Size of Laboratories including Computer Labs (in sq.
                    mtr)
                  </td>
                  <td className="px-4 py-3">{disclosure.labs_count_size}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">4</td>
                  <td className="px-4 py-3 text-slate-700">
                    No. and Size of Library (in sq. mtr)
                  </td>
                  <td className="px-4 py-3">{disclosure.library_details}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">5</td>
                  <td className="px-4 py-3 text-slate-700">
                    Internet Facility (Yes / No)
                  </td>
                  <td className="px-4 py-3">{disclosure.internet_facility}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">6</td>
                  <td className="px-4 py-3 text-slate-700">
                    No. of Girls Toilets
                  </td>
                  <td className="px-4 py-3">{disclosure.girls_toilets}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">7</td>
                  <td className="px-4 py-3 text-slate-700">
                    No. of Boys Toilets
                  </td>
                  <td className="px-4 py-3">{disclosure.boys_toilets}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">8</td>
                  <td className="px-4 py-3 text-slate-700">
                    No. of CWSN (Children with Special Needs) Toilets
                  </td>
                  <td className="px-4 py-3">{disclosure.cwsn_toilets}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">9</td>
                  <td className="px-4 py-3 text-slate-700">
                    Link of YouTube Video of the Inspection of School Covering
                    the Infrastructure
                  </td>
                  <td className="px-4 py-3">
                    {hasSafeYoutubeUrl ? (
                      <a
                        href={disclosure.inspection_youtube_url.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sps-btn sps-btn-primary group inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#102B52] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4F91]"
                      >
                        <PlayCircle
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        <span>Watch Inspection Video</span>
                        <ExternalLink
                          className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </a>
                    ) : (
                      <span className="inline-flex items-center rounded-md bg-[#D4CCB9] px-2.5 py-1 text-xs font-medium text-[#2B384A]">
                        Pending Upload
                      </span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
