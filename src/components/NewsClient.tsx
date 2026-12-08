"use client";

import { useState } from "react";
import { Bell, Calendar, ExternalLink } from "lucide-react";
import { isSafeLinkUrl } from "@/lib/utils";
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
        className="flex w-full max-w-full flex-nowrap gap-2 overflow-x-auto whitespace-nowrap rounded-2xl border-2 border-[#9E947E] bg-[#C9C0AE] p-2 shadow-inner sm:inline-flex sm:w-auto sm:flex-wrap"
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
            className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-xl px-4 py-2 text-sm transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] cursor-pointer ${
              filter === tab.value
                ? "border-2 border-[#D9A441] bg-[#102B52] font-bold text-white shadow-md"
                : "border border-[#9E947E] bg-[#E4DDD0] font-semibold text-[#102B52] shadow-xs hover:border-[#102B52] hover:bg-[#D4CCB9]"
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
              className="animate-fade-up rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-6 shadow-xs transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#1D4F91]/60 hover:shadow-sm"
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

              <h2 className="mt-3 font-heading text-lg font-bold text-[#102B52]">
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
        <div className="rounded-2xl border border-dashed border-[#9E947E] bg-[#E4DDD0] p-10 text-center text-sm text-[#2B384A]">
          No notices or events found in this category.
        </div>
      )}
    </div>
  );
}
