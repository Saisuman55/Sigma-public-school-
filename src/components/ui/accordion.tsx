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
        "divide-y divide-[#dcdde3] rounded-2xl border border-[#dcdde3] bg-[#ffffff]",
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
        className="flex min-h-[52px] w-full items-center justify-between gap-4 py-3 text-left font-heading text-sm font-bold text-[#2a2137] transition-colors duration-150 hover:text-[#c93418] sm:text-base cursor-pointer"
      >
        <span>{title}</span>
        <span
          className={cn(
            "inline-flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150",
            open
              ? "border-[#f29a1f] bg-[#2a2137] text-[#f8c677] shadow-xs"
              : "border-[#c7c9d3] bg-[#eceef2] text-[#2a2137]"
          )}
          aria-hidden="true"
        >
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
              open && "rotate-180"
            )}
          />
        </span>
      </button>
      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        )}
      >
        <div className="overflow-hidden">
          <div className="pb-4 pt-1 text-sm leading-relaxed text-[#5e606b]">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
