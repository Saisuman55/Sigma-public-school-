import { cn } from "@/lib/utils";

export function Separator({ className }: { className?: string }) {
  return <hr className={cn("border-0 border-t border-[#B3AA96]", className)} />;
}
