"use client";

import { useState } from "react";
import { CheckCircle2, Search, X } from "lucide-react";
import { Accordion, AccordionItem } from "@/components/ui/accordion";

export function ParentFaqAccordion({
  documents,
  faqs,
}: {
  documents: string[];
  faqs: { q: string; a: string }[];
}) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();

  const matchesDocs =
    !normalized ||
    "required documents at admission verification".includes(normalized) ||
    documents.some((doc) => doc.toLowerCase().includes(normalized));

  const filteredFaqs = normalized
    ? faqs.filter(
        (item) =>
          item.q.toLowerCase().includes(normalized) ||
          item.a.toLowerCase().includes(normalized)
      )
    : faqs;

  const hasResults = matchesDocs || filteredFaqs.length > 0;

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102B52]/60"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search admission questions or documents..."
          aria-label="Search admission FAQs and documents"
          className="min-h-11 w-full rounded-xl border border-[#B3AA96] bg-[#FAF8F4] py-2.5 pl-10 pr-12 text-base text-[#1E2A3A] placeholder:text-[#2B384A]/60 focus:border-[#1D4F91] focus:outline-none sm:text-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear FAQ search"
            className="sps-btn-icon absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#102B52]/70 hover:bg-[#D4CCB9] hover:text-[#102B52] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {hasResults ? (
        <Accordion className="[&_button]:transition-[transform,color] [&_button]:duration-150 [&_button]:ease-out [&_button:active]:scale-[0.99]">
          {matchesDocs && (
            <AccordionItem
              title="Required Documents at Admission Verification"
              defaultOpen
            >
              <ul className="flex flex-col gap-2.5 text-sm text-[#2B384A]">
                {documents.map((doc) => (
                  <li key={doc} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6E1B]"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-words">{doc}</span>
                  </li>
                ))}
              </ul>
            </AccordionItem>
          )}
          {filteredFaqs.map((faq) => (
            <AccordionItem key={faq.q} title={faq.q} defaultOpen={Boolean(normalized)}>
              <p>{faq.a}</p>
            </AccordionItem>
          ))}
        </Accordion>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#9E947E] bg-[#E4DDD0] p-6 text-center text-sm text-[#2B384A]">
          <p>No matching admission questions found for &ldquo;{query}&rdquo;.</p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="sps-btn mt-3 inline-flex min-h-11 items-center justify-center rounded-xl border border-[#102B52] bg-[#102B52] px-4 py-2 text-xs font-bold text-white hover:bg-[#1D4F91] cursor-pointer"
          >
            Clear search
          </button>
        </div>
      )}
    </div>
  );
}
