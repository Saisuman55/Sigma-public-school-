"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ImageIcon, ShieldCheck } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { GalleryCategory, GalleryItem } from "@/lib/types";

const CATEGORIES: { value: "ALL" | GalleryCategory; label: string }[] = [
  { value: "ALL", label: "All Photos" },
  { value: "CAMPUS", label: "Campus" },
  { value: "ACADEMICS", label: "Academics" },
  { value: "SPORTS", label: "Sports" },
  { value: "EVENTS", label: "Events" },
];

export function GalleryClient({ items }: { items: GalleryItem[] }) {
  const [selectedCategory, setSelectedCategory] = useState<
    "ALL" | GalleryCategory
  >("ALL");
  const [activeItem, setActiveItem] = useState<GalleryItem | null>(null);

  const filtered =
    selectedCategory === "ALL"
      ? items
      : items.filter((item) => item.category === selectedCategory);

  const activeIndex = activeItem
    ? filtered.findIndex((item) => item.id === activeItem.id)
    : -1;

  const showPrev = () => {
    if (filtered.length <= 1 || activeIndex < 0) return;
    const prevIdx = (activeIndex - 1 + filtered.length) % filtered.length;
    setActiveItem(filtered[prevIdx]);
  };

  const showNext = () => {
    if (filtered.length <= 1 || activeIndex < 0) return;
    const nextIdx = (activeIndex + 1) % filtered.length;
    setActiveItem(filtered[nextIdx]);
  };

  useEffect(() => {
    if (!activeItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (filtered.length > 1 && activeIndex >= 0) {
          setActiveItem(
            filtered[(activeIndex - 1 + filtered.length) % filtered.length]
          );
        }
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (filtered.length > 1 && activeIndex >= 0) {
          setActiveItem(filtered[(activeIndex + 1) % filtered.length]);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeItem, activeIndex, filtered]);

  return (
    <div className="space-y-8">
      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Gallery categories"
        className="flex w-full max-w-full flex-nowrap gap-2 overflow-x-auto whitespace-nowrap rounded-2xl border-2 border-[#c7c9d3] bg-[#C4D9EC] p-2 shadow-inner sm:inline-flex sm:w-auto sm:flex-wrap"
      >
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.value;
          return (
            <button
              key={cat.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat.value)}
              className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-xl px-4 py-2 text-sm transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] cursor-pointer ${
                active
                  ? "border-2 border-[#f29a1f] bg-[#2a2137] font-bold text-white shadow-md"
                  : "border border-[#c7c9d3] bg-[#F5ECD7] font-semibold text-[#2a2137] shadow-xs hover:border-[#2a2137] hover:bg-[#E2EEF9]"
              }`}
            >
              <span>
                {cat.label} (
                {cat.value === "ALL"
                  ? items.length
                  : items.filter((i) => i.category === cat.value).length}
                )
              </span>
            </button>
          );
        })}
      </div>

      {/* Grid */}
      {filtered.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveItem(item)}
              className="animate-fade-up group overflow-hidden rounded-2xl border border-[#CBBFA4] bg-[#F5ECD7] text-left transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#c93418] hover:shadow-md cursor-pointer"
            >
              <div className="aspect-4/3 overflow-hidden bg-[#E2EEF9]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image_url}
                  alt={item.title}
                  width={640}
                  height={480}
                  className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
                />
              </div>
              <div className="p-4">
                <span className="inline-block rounded-md bg-[#E2EEF9] px-2 py-0.5 text-[11px] font-bold uppercase text-[#2a2137]">
                  {item.category}
                </span>
                <h2 className="mt-2 font-heading text-base font-bold text-[#2a2137]">
                  {item.title}
                </h2>
                {item.caption && (
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                    {item.caption}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#c7c9d3] bg-[#F5ECD7] p-12 text-center">
          <ImageIcon
            className="mx-auto h-10 w-10 text-[#2a2137]/50"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-heading text-base font-bold text-[#1e2130]">
            No Photographs Published Yet
          </h2>
          <p className="mt-1 text-sm text-[#5e606b]">
            Campus photographs for this category will appear here once published
            by the School Office.
          </p>
        </div>
      )}

      {/* Parental Consent Note */}
      <div className="flex items-start gap-3 rounded-xl border border-[#CBBFA4] bg-[#E2EEF9] p-4 text-xs text-[#5e606b]">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-[#c93418]"
          aria-hidden="true"
        />
        <p>
          <strong>Privacy &amp; Parental Consent Notice:</strong> All student
          and campus photographs published on the official Sigma Public School
          website are curated by the School Office with appropriate parental
          consent. Parents may contact the School Office to request removal of
          any photograph.
        </p>
      </div>

      {/* Accessible Lightbox Dialog */}
      <Dialog
        open={Boolean(activeItem)}
        onOpenChange={(open) => {
          if (!open) setActiveItem(null);
        }}
        title={activeItem?.title || ""}
        subtitle={activeItem?.category}
      >
        {activeItem && (
          <>
            <div className="relative flex max-h-[70dvh] items-center justify-center overflow-hidden bg-slate-950">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeItem.image_url}
                alt={activeItem.title}
                className="max-h-[70dvh] w-auto object-contain"
              />
              {filtered.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={showPrev}
                    aria-label="Previous photo"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#2a2137]/80 text-white backdrop-blur-md transition-[background-color,transform] duration-150 hover:bg-[#2a2137] active:scale-95 cursor-pointer"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={showNext}
                    aria-label="Next photo"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#2a2137]/80 text-white backdrop-blur-md transition-[background-color,transform] duration-150 hover:bg-[#2a2137] active:scale-95 cursor-pointer"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
            {activeItem.caption && (
              <p className="bg-[#F5ECD7] px-5 py-3 text-sm text-[#5e606b]">
                {activeItem.caption}
              </p>
            )}
          </>
        )}
      </Dialog>
    </div>
  );
}
