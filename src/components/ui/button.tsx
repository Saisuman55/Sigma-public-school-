import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "gold" | "outline" | "ghost";
  size?: "sm" | "default" | "lg";
}

export const buttonVariants = {
  base: "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 cursor-pointer",
  variant: {
    default:
      "border-2 border-[#0B1F3D] bg-[#102B52] text-white shadow-sm hover:border-[#1D4F91] hover:bg-[#1D4F91] hover:shadow-md",
    gold: "border-2 border-[#B8862D] bg-[#D9A441] text-[#102B52] font-bold shadow-sm hover:bg-[#E5B454] hover:shadow-md",
    outline:
      "border-2 border-[#102B52]/70 bg-[#E4DDD0] text-[#102B52] font-bold shadow-xs hover:border-[#102B52] hover:bg-[#D4CCB9] hover:shadow-sm",
    ghost:
      "border border-[#9E947E] bg-[#E4DDD0]/70 text-[#102B52] hover:border-[#102B52]/60 hover:bg-[#D4CCB9]",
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
