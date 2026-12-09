import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "gold" | "outline" | "ghost";
  size?: "sm" | "default" | "lg";
}

export const buttonVariants = {
  base: "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 cursor-pointer",
  variant: {
    default:
      "border-2 border-[#1e2130] bg-[#2a2137] text-white shadow-sm hover:border-[#c93418] hover:bg-[#c93418] hover:shadow-md",
    gold: "border-2 border-[#d98212] bg-[#f29a1f] text-[#2a2137] font-bold shadow-sm hover:bg-[#E5B454] hover:shadow-md",
    outline:
      "border-2 border-[#2a2137]/70 bg-[#F5ECD7] text-[#2a2137] font-bold shadow-xs hover:border-[#2a2137] hover:bg-[#E2EEF9] hover:shadow-sm",
    ghost:
      "border border-[#c7c9d3] bg-[#F5ECD7]/70 text-[#2a2137] hover:border-[#2a2137]/60 hover:bg-[#E2EEF9]",
  },
  size: {
    sm: "min-h-[38px] px-3.5 py-1.5 text-xs",
    default: "min-h-[44px] px-5 py-2.5 text-sm",
    lg: "min-h-[48px] px-6 py-3 text-sm",
  },
};

export function Button({
  className,
  variant = "default",
  size = "default",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        buttonVariants.base,
        buttonVariants.variant[variant],
        buttonVariants.size[size],
        className
      )}
      {...props}
    />
  );
}
