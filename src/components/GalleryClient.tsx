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
        className="flex w-full max-w-full flex-nowrap gap-2 overflow-x-auto whitespace-nowrap rounded-2xl border-2 border-[#9E947E] bg-[#C9C0AE] p-2 shadow-inner sm:inline-flex sm:w-auto sm:flex-wrap"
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
                  ? "border-2 border-[#D9A441] bg-[#102B52] font-bold text-white shadow-md"
                  : "border border-[#9E947E] bg-[#E4DDD0] font-semibold text-[#102B52] shadow-xs hover:border-[#102B52] hover:bg-[#D4CCB9]"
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
              className="animate-fade-up group overflow-hidden rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] text-left transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#1D4F91] hover:shadow-md cursor-pointer"
            >
              <div className="aspect-4/3 overflow-hidden bg-[#D4CCB9]">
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
                <span className="inline-block rounded-md bg-[#D4CCB9] px-2 py-0.5 text-[11px] font-bold uppercase text-[#102B52]">
                  {item.category}
                </span>
                <h2 className="mt-2 font-heading text-base font-bold text-[#102B52]">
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
        <div className="rounded-2xl border border-dashed border-[#9E947E] bg-[#E4DDD0] p-12 text-center">
          <ImageIcon
            className="mx-auto h-10 w-10 text-[#102B52]/50"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-heading text-base font-bold text-[#1E2A3A]">
            No Photographs Published Yet
          </h2>
          <p className="mt-1 text-sm text-[#2B384A]">
            Campus photographs for this category will appear here once published
            by the School Office.
          </p>
        </div>
      )}

      {/* Parental Consent Note */}
      <div className="flex items-start gap-3 rounded-xl border border-[#B3AA96] bg-[#D4CCB9] p-4 text-xs text-[#2B384A]">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4F91]"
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
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#102B52]/80 text-white backdrop-blur-md transition-[background-color,transform] duration-150 hover:bg-[#102B52] active:scale-95 cursor-pointer"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={showNext}
                    aria-label="Next photo"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#102B52]/80 text-white backdrop-blur-md transition-[background-color,transform] duration-150 hover:bg-[#102B52] active:scale-95 cursor-pointer"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
            {activeItem.caption && (
              <p className="bg-[#E4DDD0] px-5 py-3 text-sm text-[#2B384A]">
                {activeItem.caption}
              </p>
            )}
          </>
        )}
      </Dialog>
    </div>
  );
}
