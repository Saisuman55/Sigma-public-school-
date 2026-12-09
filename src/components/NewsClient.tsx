"use client";

import { useState } from "react";
import { Bell, Calendar, ExternalLink, Search, X } from "lucide-react";
import { isSafeLinkUrl } from "@/lib/utils";
import type { NoticeEvent, NoticeType } from "@/lib/types";

export function NewsClient({ items }: { items: NoticeEvent[] }) {
  const [filter, setFilter] = useState<"ALL" | NoticeType>("ALL");
  const [query, setQuery] = useState("");

  const normalizedQuery = query.trim().toLowerCase();
  const byType =
    filter === "ALL" ? items : items.filter((item) => item.type === filter);
  const filtered = normalizedQuery
    ? byType.filter(
        (item) =>
          item.title.toLowerCase().includes(normalizedQuery) ||
          item.summary.toLowerCase().includes(normalizedQuery)
      )
    : byType;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter notices and events"
          className="flex w-full max-w-full flex-nowrap gap-2 overflow-x-auto whitespace-nowrap rounded-2xl border-2 border-[#c7c9d3] bg-[#D5E4F2] p-2 shadow-inner sm:inline-flex sm:w-auto sm:flex-wrap"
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
                    ? "border-2 border-[#f29a1f] bg-[#2a2137] font-bold text-white shadow-md"
                    : "border border-[#c7c9d3] bg-[#FDF9EE] font-semibold text-[#2a2137] shadow-xs hover:border-[#2a2137] hover:bg-[#E8F1FA]"
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2a2137]/60"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notices..."
            aria-label="Search school notices and events"
            className="min-h-[44px] w-full rounded-xl border border-[#D8D0BE] bg-[#FDF9EE] py-2.5 pl-10 pr-10 text-base sm:text-sm text-[#1e2130] placeholder:text-[#5e606b]/60 focus:border-[#c93418] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear notice search"
              className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#2a2137]/70 hover:bg-[#E8F1FA] hover:text-[#2a2137] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="space-y-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="animate-fade-up rounded-2xl border border-[#D8D0BE] bg-[#FDF9EE] p-6 shadow-xs transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#c93418]/60 hover:shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-bold uppercase ${
                      item.type === "EVENT"
                        ? "bg-[#DCEAF7] text-[#2a2137]"
                        : "bg-[#E8F1FA] text-[#2a2137]"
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

              <h2 className="mt-3 font-heading text-lg font-bold text-[#2a2137]">
                {item.title}
              </h2>
              <p className="mt-2 max-w-prose text-sm leading-relaxed text-slate-600">
                {item.summary}
              </p>

              {isSafeLinkUrl(item.pdf_url) && (
                <div className="mt-4">
                  <a
                    href={item.pdf_url.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#2a2137] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#c93418]"
                  >
                    <span>Download Circular PDF</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#c7c9d3] bg-[#FDF9EE] p-10 text-center text-sm text-[#5e606b]">
          <p>
            {normalizedQuery
              ? `No notices or events matching "${query}".`
              : "No notices or events found in this category."}
          </p>
          {normalizedQuery && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-3 inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#2a2137] bg-[#2a2137] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#c93418] cursor-pointer"
            >
              Clear search
            </button>
          )}
        </div>
      )}
    </div>
  );
}
