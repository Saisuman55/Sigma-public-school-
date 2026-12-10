"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bell,
  Calendar,
  ExternalLink,
  Search,
  Share2,
  X,
} from "lucide-react";
import { isSafeLinkUrl } from "@/lib/utils";
import type { NoticeEvent, NoticeType } from "@/lib/types";

export function NewsClient({ items }: { items: NoticeEvent[] }) {
  const [filter, setFilter] = useState<"ALL" | NoticeType>("ALL");
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [query, setQuery] = useState("");

  const urgentCount = items.filter((item) => item.is_urgent).length;
  const normalizedQuery = query.trim().toLowerCase();
  const byType =
    filter === "ALL" ? items : items.filter((item) => item.type === filter);
  const byUrgency = urgentOnly
    ? byType.filter((item) => item.is_urgent)
    : byType;
  const filtered = normalizedQuery
    ? byUrgency.filter(
        (item) =>
          item.title.toLowerCase().includes(normalizedQuery) ||
          item.summary.toLowerCase().includes(normalizedQuery)
      )
    : byUrgency;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter notices and events"
          className="flex w-full max-w-full flex-nowrap gap-2 overflow-x-auto whitespace-nowrap rounded-2xl border-2 border-[#9E947E] bg-[#C9C0AE] p-2 shadow-inner sm:inline-flex sm:w-auto sm:flex-wrap"
        >
          {[
            { value: "ALL" as const, label: "All Updates" },
            { value: "NOTICE" as const, label: "Notices & Circulars" },
            { value: "EVENT" as const, label: "Upcoming Events" },
          ].map((tab) => {
            const count =
              tab.value === "ALL"
                ? items.length
                : items.filter((i) => i.type === tab.value).length;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={filter === tab.value}
                onClick={() => setFilter(tab.value)}
                className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-xl px-4 py-2 text-sm transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] cursor-pointer ${
                  filter === tab.value
                    ? "border-2 border-[#D9A441] bg-[#102B52] font-bold text-white shadow-md"
                    : "border border-[#9E947E] bg-[#E4DDD0] font-semibold text-[#102B52] shadow-xs hover:border-[#102B52] hover:bg-[#D4CCB9]"
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <button
            type="button"
            aria-pressed={urgentOnly}
            onClick={() => setUrgentOnly((prev) => !prev)}
            className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] ${
              urgentOnly
                ? "border-2 border-[#D9A441] bg-[#102B52] font-bold text-white shadow-sm"
                : "border border-[#9E947E] bg-[#E4DDD0] text-[#102B52] hover:border-[#102B52] hover:bg-[#D4CCB9]"
            }`}
          >
            <AlertTriangle
              className={`h-4 w-4 ${urgentOnly ? "text-[#D9A441]" : "text-amber-700"}`}
              aria-hidden="true"
            />
            <span>Urgent Only ({urgentCount})</span>
          </button>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B52]/60"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notices..."
              aria-label="Search school notices and events"
              className="min-h-11 w-full rounded-xl border border-[#B3AA96] bg-[#FAF8F4] py-2.5 pl-10 pr-12 text-base text-[#1E2A3A] placeholder:text-[#2B384A]/60 focus:border-[#1D4F91] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear notice search"
                className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#102B52]/70 hover:bg-[#D4CCB9] hover:text-[#102B52]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="space-y-4">
          {filtered.map((item) => {
            const shareText = encodeURIComponent(
              `${item.title}${item.event_date ? ` (${item.event_date})` : ""}\n${item.summary}\n— Sigma Public School, Khordha`
            );
            const whatsappShareUrl = `https://wa.me/?text=${shareText}`;
            return (
              <article
                key={item.id}
                id={`notice-${item.id}`}
                className="animate-fade-up scroll-mt-28 rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-4 shadow-xs transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#1D4F91]/60 hover:shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-bold uppercase ${
                        item.type === "EVENT"
                          ? "bg-[#C9D3E0] text-[#102B52]"
                          : "bg-[#D4CCB9] text-[#102B52]"
                      }`}
                    >
                      <Bell className="h-3 w-3" aria-hidden="true" />
                      {item.type}
                    </span>
                    {item.is_urgent && (
                      <span className="rounded-md bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                        Urgent / Important
                      </span>
                    )}
                  </div>

                  {item.event_date && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{item.event_date}</span>
                    </span>
                  )}
                </div>

                <h2 className="mt-3 break-words font-heading text-lg font-bold text-[#102B52]">
                  {item.title}
                </h2>
                <p className="mt-2 max-w-prose break-words text-sm leading-relaxed text-slate-600">
                  {item.summary}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  {isSafeLinkUrl(item.pdf_url) && (
                    <a
                      href={item.pdf_url.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#102B52] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4F91]"
                    >
                      <span>Download Circular PDF</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#102B52]/30 bg-[#FAF8F4] px-3.5 py-2 text-xs font-semibold text-[#102B52] transition-colors hover:border-[#102B52] hover:bg-[#D4CCB9]"
                  >
                    <Share2 className="h-3.5 w-3.5 text-[#1D4F91]" aria-hidden="true" />
                    <span>Share on WhatsApp</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#9E947E] bg-[#E4DDD0] p-10 text-center text-sm text-[#2B384A]">
          <p>
            {normalizedQuery
              ? `No notices or events matching "${query}".`
              : urgentOnly
                ? "No urgent notices or events found in this category."
                : "No notices or events found in this category."}
          </p>
          {(normalizedQuery || urgentOnly) && (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {normalizedQuery && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-[#102B52] bg-[#102B52] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1D4F91]"
                >
                  Clear search
                </button>
              )}
              {urgentOnly && (
                <button
                  type="button"
                  onClick={() => setUrgentOnly(false)}
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-[#102B52] bg-[#FAF8F4] px-4 py-2 text-xs font-bold text-[#102B52] transition-colors hover:bg-[#D4CCB9]"
                >
                  Show all notices
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
