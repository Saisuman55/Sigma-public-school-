"use client";

import { useState } from "react";
import { Bell, Calendar, ExternalLink } from "lucide-react";
import type { NoticeEvent, NoticeType } from "@/lib/types";

export function NewsClient({ items }: { items: NoticeEvent[] }) {
  const [filter, setFilter] = useState<"ALL" | NoticeType>("ALL");

  const filtered =
    filter === "ALL" ? items : items.filter((item) => item.type === filter);

  return (
    <div className="space-y-8">
      <div
        role="tablist"
        aria-label="Filter notices and events"
        className="flex flex-wrap gap-2"
      >
        {[
          { value: "ALL" as const, label: "All Updates" },
          { value: "NOTICE" as const, label: "Notices & Circulars" },
          { value: "EVENT" as const, label: "Upcoming Events" },
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={filter === tab.value}
            onClick={() => setFilter(tab.value)}
            className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              filter === tab.value
                ? "bg-[#102B52] text-white"
                : "border border-[#C9C0AE] bg-[#F2EDE2] text-[#1E2A3A] hover:bg-[#E2DBCC]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div className="space-y-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-[#C9C0AE] bg-[#F2EDE2] p-6 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-bold uppercase ${
                      item.type === "EVENT"
                        ? "bg-blue-50 text-[#1D4F91]"
                        : "bg-slate-100 text-[#102B52]"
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

              <h2 className="mt-3 font-heading text-lg font-bold text-[#102B52]">
                {item.title}
              </h2>
              <p className="mt-2 max-w-prose text-sm leading-relaxed text-slate-600">
                {item.summary}
              </p>

              {item.pdf_url && (
                <div className="mt-4">
                  <a
                    href={item.pdf_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#102B52] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4F91]"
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
        <div className="rounded-2xl border border-dashed border-[#B5AB96] bg-[#F2EDE2] p-10 text-center text-sm text-[#3B495C]">
          No notices or events found in this category.
        </div>
      )}
    </div>
  );
}
