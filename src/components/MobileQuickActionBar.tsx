import Link from "next/link";
import { ArrowRight, MessageCircle, Phone } from "lucide-react";

interface MobileQuickActionBarProps {
  telHref?: string;
  whatsappUrl?: string;
  enquireHref?: string;
}

export function MobileQuickActionBar({
  telHref,
  whatsappUrl,
  enquireHref = "#enquiry-form",
}: MobileQuickActionBarProps) {
  return (
    <div
      aria-label="Mobile quick actions"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[#D9A441]/50 bg-[#102B52]/95 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(16,43,82,0.28)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto flex max-w-md items-center gap-2">
        {telHref && (
          <a
            href={telHref}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-[#16345E] px-2.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1D4F91]"
          >
            <Phone className="h-3.5 w-3.5 text-[#D9A441]" aria-hidden="true" />
            <span>Call</span>
          </a>
        )}

        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-2.5 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-600"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
        )}

        <Link
          href={enquireHref}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-xl border border-[#F4D08A] bg-[#D9A441] px-2.5 py-2 text-xs font-bold text-[#102B52] transition-colors hover:bg-[#e5b354]"
        >
          <span>Enquire</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
