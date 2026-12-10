"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function Accordion({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "divide-y divide-[#B3AA96] rounded-2xl border border-[#B3AA96] bg-[#E4DDD0]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function AccordionItem({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(defaultOpen);

  return (
    <div className="px-5 py-1">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[52px] w-full items-center justify-between gap-4 py-3 text-left font-heading text-sm font-bold text-[#102B52] transition-[transform,color] duration-150 ease-out hover:text-[#1D4F91] active:scale-[0.99] sm:text-base cursor-pointer"
      >
        <span>{title}</span>
        <span
          className={cn(
            "inline-flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150",
            open
              ? "border-[#D9A441] bg-[#102B52] text-[#F6D58E] shadow-xs"
              : "border-[#9E947E] bg-[#D4CCB9] text-[#102B52]"
          )}
          aria-hidden="true"
        >
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform duration-[240ms] ease-[var(--ease-out)]",
              open && "rotate-180"
            )}
          />
        </span>
      </button>
      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-[240ms] ease-[var(--ease-out)]",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        )}
      >
        <div className="overflow-hidden">
          <div className="pb-4 pt-1 text-sm leading-relaxed text-[#2B384A]">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
