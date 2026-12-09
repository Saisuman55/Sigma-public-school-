import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "navy" | "gold" | "outline" | "muted" | "amber";
}

const VARIANT_CLASSES: Record<NonNullable<BadgeProps["variant"]>, string> = {
  navy: "bg-[#2a2137] text-white",
  gold: "bg-[#f29a1f]/18 text-[#2a2137] border border-[#f29a1f]/55",
  outline: "border border-[#dcdde3] bg-[#ffffff] text-[#2a2137]",
  muted: "bg-[#eceef2] text-[#1e2130]",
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
