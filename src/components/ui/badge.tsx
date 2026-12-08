import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "navy" | "gold" | "outline" | "muted" | "amber";
}

const VARIANT_CLASSES: Record<NonNullable<BadgeProps["variant"]>, string> = {
  navy: "bg-[#102B52] text-white",
  gold: "bg-[#D9A441]/18 text-[#102B52] border border-[#D9A441]/55",
  outline: "border border-[#DBD5C9] bg-[#FAF8F4] text-[#102B52]",
  muted: "bg-[#EFECE4] text-[#1E2A3A]",
  amber: "bg-amber-100 text-amber-900",
};

export function Badge({
  className,
  variant = "muted",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold leading-none",
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    />
  );
}
