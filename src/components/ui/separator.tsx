import { cn } from "@/lib/utils";

export function Separator({ className }: { className?: string }) {
  return <hr className={cn("border-0 border-t border-[#C9C0AE]", className)} />;
}
