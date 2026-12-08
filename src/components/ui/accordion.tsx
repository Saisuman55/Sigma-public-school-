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
        "divide-y divide-[#DBD5C9] rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4]",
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
        className="flex min-h-[52px] w-full items-center justify-between gap-4 py-3 text-left font-heading text-sm font-bold text-[#102B52] transition-colors duration-150 hover:text-[#1D4F91] sm:text-base cursor-pointer"
      >
        <span>{title}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
            open && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className="pb-4 pt-1 text-sm leading-relaxed text-slate-600">
          {children}
        </div>
      )}
    </div>
  );
}
