"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Download,
  FileText,
  Printer,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

type EventCategory = "All" | "Admissions" | "Academic" | "Exam" | "PTM" | "Holiday";

interface CalendarItem {
  id: string;
  month: string;
  window: string;
  title: string;
  category: Exclude<EventCategory, "All">;
  notes: string;
}

const CALENDAR_ITEMS: CalendarItem[] = [
  {
    id: "apr-session",
    month: "April 2027",
    window: "Early April",
    title: "New Academic Session Commencement (2027–28)",
    category: "Academic",
    notes: "Orientation for Pre-Nursery to Class X. Shift timings confirmed by School Office.",
  },
  {
    id: "apr-ptm",
    month: "April 2027",
    window: "Last Working Saturday",
    title: "Monthly Parent-Teacher Meeting (PTM)",
    category: "PTM",
    notes: "General academic planning and textbook/stationery guidance.",
  },
  {
    id: "may-summer",
    month: "May – June 2027",
    window: "Mid May – Mid June",
    title: "Summer Vacation (Office Open on Scheduled Days)",
    category: "Holiday",
    notes: "Exact reopening date notified via official school notice.",
  },
  {
    id: "jul-pa1",
    month: "July 2027",
    window: "Mid July",
    title: "Periodic Assessment – I (PA-I)",
    category: "Exam",
    notes: "Applicable as per class-wise NCERT/CBSE assessment schedule.",
  },
  {
    id: "aug-cutoff",
    month: "August 2027",
    window: "31 August",
    title: "CBSE Rule 6.5 Admission Cut-Off (Classes IX & X)",
    category: "Admissions",
    notes: "Admissions after 31 August require Principal-level review and attendance compliance.",
  },
  {
    id: "sep-term1",
    month: "September 2027",
    window: "Mid – Late September",
    title: "Half-Yearly / Term-I Examinations",
    category: "Exam",
    notes: "Detailed date sheet published on the Notices page prior to exams.",
  },
  {
    id: "oct-puja",
    month: "October 2027",
    window: "Festive Break",
    title: "Dussehra / Puja Holidays",
    category: "Holiday",
    notes: "Exact holiday dates follow the Odisha state & school circular.",
  },
  {
    id: "dec-pa2",
    month: "December 2027",
    window: "Early – Mid December",
    title: "Periodic Assessment – II (PA-II) & Pre-Board Readiness",
    category: "Exam",
    notes: "Evaluated answer sheets shared during the monthly PTM.",
  },
  {
    id: "jan-adm",
    month: "January – March 2028",
    window: "Rolling Window",
    title: "Admissions Window (Pre-Nursery to Class IX)",
    category: "Admissions",
    notes: "Enquiry, campus interaction, and original document verification at the Khordha campus.",
  },
  {
    id: "feb-annual",
    month: "February – March 2028",
    window: "Late February – March",
    title: "Annual / Term-II Examinations & Report Cards",
    category: "Exam",
    notes: "Final academic progression results announced per school schedule.",
  },
];

const QUICK_DOWNLOADS = [
  {
    title: "Mandatory Public Disclosure (Appendix-IX)",
    desc: "CBSE Circular 01/2026 Revised Appendix-IX with printable A4 layout.",
    href: "/mandatory-public-disclosure",
    action: "Open & Print",
  },
  {
    title: "Academic Year 2027–28 Fee Structure",
    desc: "Published class-wise fee breakdown for Nursery through Class IX.",
    href: "/admissions#fee-structure",
    action: "View Fees",
  },
  {
    title: "Admission Enquiry Form",
    desc: "Submit your ward's details and request a callback from the School Office.",
    href: "/admissions/enquiry",
    action: "Open Enquiry",
  },
  {
    title: "RTE Section 12(1)(c) Information",
    desc: "Odisha RTE Paradarshi portal guide and entry-level eligibility details.",
    href: "/rte-admissions",
    action: "Read Guide",
  },
  {
    title: "Official Notices & Circulars",
    desc: "Latest published announcements, urgent alerts, and exam date sheets.",
    href: "/news",
    action: "View Notices",
  },
];

const CATEGORIES: EventCategory[] = [
  "All",
  "Academic",
  "Admissions",
  "Exam",
  "PTM",
  "Holiday",
];

export function AcademicCalendarClient() {
  const [selected, setSelected] = useState<EventCategory>("All");

  const filtered = useMemo(() => {
    if (selected === "All") return CALENDAR_ITEMS;
    return CALENDAR_ITEMS.filter((item) => item.category === selected);
  }, [selected]);

  return (
    <div className="space-y-10">
      {/* Calendar Card */}
      <Card className="p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4F91]">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              <span>Session 2027–28 Indicative Schedule</span>
            </div>
            <h2 className="mt-1 font-heading text-2xl font-bold text-[#102B52]">
              Academic Calendar &amp; Milestones
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[#2B384A]">
              Key academic, assessment, PTM, and admission milestones. Exact dates
              are confirmed through official circulars on the{" "}
              <Link
                href="/news"
                className="font-semibold text-[#1D4F91] underline underline-offset-4"
              >
                Notices page
              </Link>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="no-print sps-btn inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#102B52]/20 bg-[#FAF8F4] px-4 py-2 text-xs font-bold text-[#102B52] hover:bg-[#102B52] hover:text-white"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Print Calendar</span>
          </button>
        </div>

        <div
          className="no-print mt-6 flex flex-wrap gap-2"
          role="group"
          aria-label="Filter calendar by category"
        >
          {CATEGORIES.map((category) => {
            const active = selected === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelected(category)}
                className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#102B52] text-white"
                    : "border border-[#B3AA96] bg-[#FAF8F4] text-[#102B52] hover:border-[#1D4F91]"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="mt-6 divide-y divide-[#DDD7CA] rounded-xl border border-[#DDD7CA] bg-[#FAF8F4]">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6"
            >
              <div className="sm:w-44 shrink-0">
                <p className="text-sm font-bold text-[#102B52]">{item.month}</p>
                <p className="text-xs text-[#2B384A]">{item.window}</p>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-base font-bold text-[#102B52]">
                    {item.title}
                  </h3>
                  <Badge variant={item.category === "Admissions" ? "gold" : "navy"}>
                    {item.category}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-[#2B384A]">{item.notes}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Downloads & Quick Links Center */}
      <Card className="p-5 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4F91]">
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Parent &amp; Student Resources</span>
        </div>
        <h2 className="mt-1 font-heading text-2xl font-bold text-[#102B52]">
          Downloads &amp; Key Documents
        </h2>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_DOWNLOADS.map((doc) => (
            <Link
              key={doc.href}
              href={doc.href}
              className="group flex flex-col justify-between rounded-xl border border-[#DDD7CA] bg-[#FAF8F4] p-4 transition-colors hover:border-[#1D4F91] hover:bg-white"
            >
              <div>
                <FileText
                  className="h-5 w-5 text-[#1D4F91]"
                  aria-hidden="true"
                />
                <h3 className="mt-3 font-heading text-sm font-bold text-[#102B52]">
                  {doc.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#2B384A]">
                  {doc.desc}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4F91]">
                <span>{doc.action}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
