"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Mail, Phone, Search, X } from "lucide-react";
import {
  formatEnquiryStatus,
  getEnquiryStatusBadgeClass,
} from "@/lib/admin-labels";

export interface DashboardEnquiryRow {
  id: string;
  reference_number: string;
  student_name: string;
  interested_class: string;
  parent_name: string;
  mobile: string;
  email: string;
  preferred_callback_method: string;
  preferred_callback_time: string;
  message: string;
  follow_up_notes: string;
  status: string;
  created_at: string;
}

export function AdminDashboardEnquirySearch({
  enquiries,
}: {
  enquiries: DashboardEnquiryRow[];
}) {
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const normalized = query.trim().toLowerCase();

  const matches = useMemo(() => {
    if (!normalized) {
      return enquiries.slice(0, 5);
    }
    return enquiries
      .filter(
        (item) =>
          item.parent_name.toLowerCase().includes(normalized) ||
          item.student_name.toLowerCase().includes(normalized) ||
          item.reference_number.toLowerCase().includes(normalized) ||
          item.mobile.includes(normalized) ||
          item.email.toLowerCase().includes(normalized) ||
          item.interested_class.toLowerCase().includes(normalized)
      )
      .slice(0, 20);
  }, [enquiries, normalized]);

  return (
    <div className="rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5CDBE] pb-3">
        <h2 className="font-heading text-base font-bold text-[#102B52]">
          {normalized
            ? `Matching Enquiries (${matches.length})`
            : "Recent Admission Enquiries"}
        </h2>
        <Link
          href="/admin/enquiries"
          className="sps-btn inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-bold text-[#1D4F91] hover:underline"
        >
          View all →
        </Link>
      </div>

      {/* Search Bar */}
      <div className="relative mt-3">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A586E]"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by parent name, child name, mobile, class, or Ref ID..."
          aria-label="Search enquiries by parent or child name"
          className="min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#EFECE4] py-2 pl-9 pr-11 text-base text-[#1E2A3A] placeholder:text-[#4A586E]/75 focus:border-[#1D4F91] focus:outline-none sm:text-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear enquiry search"
            className="sps-btn-icon absolute right-0.5 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#4A586E] hover:bg-[#D4CCB9] hover:text-[#102B52] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {matches.length === 0 ? (
        <p className="py-6 text-sm text-[#4A586E]">
          {normalized
            ? `No enquiries matched "${query}".`
            : "No admission enquiries recorded yet."}
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-[#E4DDD0]">
          {matches.map((enq) => {
            const isOpen = expandedId === enq.id;
            return (
              <li key={enq.id} className="py-3 text-sm">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedId(isOpen ? null : enq.id)}
                  className="sps-btn flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#102B52]">
                      {enq.student_name}{" "}
                      <span className="text-xs font-normal text-[#4A586E]">
                        ({enq.interested_class})
                      </span>
                    </p>
                    <p className="text-xs text-[#4A586E]">
                      Parent: {enq.parent_name} • {enq.reference_number}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${getEnquiryStatusBadgeClass(
                        enq.status
                      )}`}
                    >
                      {formatEnquiryStatus(enq.status)}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#4A586E] transition-transform duration-150 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>

                {isOpen && (
                  <div className="mt-3 rounded-xl border border-[#D5CDBE] bg-[#EFECE4] p-3.5 text-xs text-[#1E2A3A] space-y-2">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      <a
                        href={`tel:${enq.mobile}`}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#1D4F91] hover:underline"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{enq.mobile}</span>
                      </a>
                      {enq.email && (
                        <a
                          href={`mailto:${enq.email}`}
                          className="inline-flex items-center gap-1.5 font-semibold text-[#1D4F91] hover:underline"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{enq.email}</span>
                        </a>
                      )}
                    </div>
                    <p>
                      <span className="font-semibold text-[#102B52]">Callback:</span>{" "}
                      {enq.preferred_callback_method} (
                      {enq.preferred_callback_time || "Anytime"}) •{" "}
                      <span className="font-semibold text-[#102B52]">Submitted:</span>{" "}
                      {new Date(enq.created_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                    {enq.message && (
                      <p>
                        <span className="font-semibold text-[#102B52]">Message:</span>{" "}
                        {enq.message}
                      </p>
                    )}
                    {enq.follow_up_notes && (
                      <p>
                        <span className="font-semibold text-[#102B52]">
                          Office Notes:
                        </span>{" "}
                        {enq.follow_up_notes}
                      </p>
                    )}
                    <div className="pt-1">
                      <Link
                        href="/admin/enquiries"
                        className="sps-btn-primary inline-flex min-h-11 items-center rounded-lg bg-[#102B52] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1D4F91]"
                      >
                        Update Status / Notes →
                      </Link>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
