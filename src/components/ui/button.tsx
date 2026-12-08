import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "gold" | "outline" | "ghost";
  size?: "sm" | "default" | "lg";
}

export const buttonVariants = {
  base: "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 cursor-pointer",
  variant: {
    default: "bg-[#102B52] text-white hover:bg-[#1D4F91]",
    gold: "bg-[#D9A441] text-[#102B52] font-bold hover:bg-[#e5b354]",
    outline:
      "border border-[#C9C2B4] bg-[#FAF8F4] text-[#102B52] hover:border-[#102B52] hover:bg-[#EFECE4]",
    ghost: "text-[#102B52] hover:bg-[#EFECE4]",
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
