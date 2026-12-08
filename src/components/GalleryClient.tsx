"use client";

import { useEffect, useRef, useState } from "react";
import { ImageIcon, ShieldCheck, X } from "lucide-react";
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
  const dialogRef = useRef<HTMLDialogElement>(null);

  const filtered =
    selectedCategory === "ALL"
      ? items
      : items.filter((item) => item.category === selectedCategory);

  const openLightbox = (item: GalleryItem) => {
    setActiveItem(item);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  };

  const closeLightbox = () => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
    setActiveItem(null);
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => setActiveItem(null);
    let pressedOutside = false;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        closeLightbox();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("close", handleClose);
    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);

    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  return (
    <div className="space-y-8">
      {/* Category Filter Tabs */}
      <div
        role="tablist"
        aria-label="Gallery categories"
        className="flex flex-wrap gap-2"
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
              className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? "bg-[#102B52] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {cat.label}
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
              onClick={() => openLightbox(item)}
              className="group overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-left shadow-xs transition-colors hover:border-[#1D4F91]/40"
            >
              <div className="aspect-4/3 overflow-hidden bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image_url}
                  alt={item.title}
                  width={640}
                  height={480}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-4">
                <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase text-[#1D4F91]">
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
        <div className="rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] p-12 text-center">
          <ImageIcon
            className="mx-auto h-10 w-10 text-slate-400"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-heading text-base font-bold text-[#102B52]">
            No Photographs Published Yet
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Campus photographs for this category will appear here once uploaded
            through the School Website CMS.
          </p>
        </div>
      )}

      {/* Parental Consent Note */}
      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs text-slate-600">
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

      {/* Native Accessible Lightbox Dialog */}
      <dialog
        ref={dialogRef}
        aria-labelledby="lightbox-title"
        className="m-auto max-h-[90dvh] w-[min(92vw,56rem)] rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl"
      >
        {activeItem && (
          <div className="flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h2
                  id="lightbox-title"
                  className="font-heading text-base font-bold text-[#102B52]"
                >
                  {activeItem.title}
                </h2>
                <p className="text-xs text-slate-600">{activeItem.category}</p>
              </div>
              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Close photograph preview"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex max-h-[70dvh] items-center justify-center overflow-hidden bg-slate-950">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeItem.image_url}
                alt={activeItem.title}
                className="max-h-[70dvh] w-auto object-contain"
              />
            </div>
            {activeItem.caption && (
              <p className="bg-white px-5 py-3 text-sm text-slate-700">
                {activeItem.caption}
              </p>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
