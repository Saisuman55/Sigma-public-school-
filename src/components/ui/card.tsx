import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#B3AA96] bg-[#E4DDD0]",
        className
      )}
      {...props}
    />
  );
}
