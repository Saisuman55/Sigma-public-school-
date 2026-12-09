"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardEdit, GraduationCap } from "lucide-react";
import { isPlaceholderValue } from "@/lib/utils";

const WHATSAPP_PREFILL = encodeURIComponent(
  "Hello Sigma Public School, I would like to enquire about admissions (Pre-Nursery to Class X)."
);

function sanitizeWhatsappNumber(raw?: string | null): string {
  if (!raw || isPlaceholderValue(raw)) return "";
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  return digits.length === 10 ? `91${digits}` : digits;
}

export function FloatingQuickActions({
  whatsappNumber,
}: {
  whatsappNumber?: string | null;
}) {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const sanitizedWa = sanitizeWhatsappNumber(whatsappNumber);
  const waHref = sanitizedWa
    ? `https://wa.me/${sanitizedWa}?text=${WHATSAPP_PREFILL}`
    : "";

  const isAdmissionsPage = pathname === "/admissions";

  return (
    <aside
      aria-label="Quick admissions actions"
      className="no-print print:hidden fixed right-2 sm:right-3 top-1/2 -translate-y-1/2 z-30 flex flex-col gap-2.5"
    >
      {/* 1. New Enquiry */}
      <div className="group relative flex items-center justify-end">
        <Link
          href="/admissions#enquiry-form"
          aria-label="Enroll Now — Open Admission Enquiry Form"
          className="animate-enroll-peek absolute right-full mr-2 sm:mr-2.5 inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-lg sm:rounded-xl border-2 border-[#f29a1f] bg-[#2a2137] px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-sm font-extrabold tracking-wide text-[#f8c677] shadow-lg transition-colors hover:bg-[#4a3a5f] hover:text-white active:scale-95 md:group-hover:opacity-100 md:group-hover:pointer-events-auto md:group-focus-within:opacity-100 md:group-focus-within:pointer-events-auto"
        >
          <GraduationCap
            className="h-3.5 w-3.5 text-[#f29a1f] sm:h-[18px] sm:w-[18px]"
            aria-hidden="true"
          />
          <span>Enroll Now</span>
        </Link>

        <Link
          href="/admissions#enquiry-form"
          aria-label="New Admission Enquiry"
          className={`animate-attention-bounce relative overflow-visible inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#2a2137]/95 backdrop-blur-sm text-[#f29a1f] ring-1 ring-[#f29a1f]/55 shadow-md transition-[transform,background-color,box-shadow] duration-200 hover:bg-[#4a3a5f] hover:shadow-lg active:scale-95 ${
            isAdmissionsPage ? "opacity-85 hover:opacity-100" : ""
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 -right-1 flex h-2.5 w-2.5"
          >
            <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-[#f29a1f] opacity-70" />
            <span className="animate-gentle-blink relative inline-flex h-2.5 w-2.5 rounded-full bg-[#f29a1f] ring-2 ring-[#ffffff]" />
          </span>
          <ClipboardEdit className="h-5 w-5" aria-hidden="true" />
        </Link>
      </div>

      {/* 2. WhatsApp */}
      {waHref && (
        <div className="group relative flex items-center justify-end">
          <span
            aria-hidden="true"
            className="hidden md:flex pointer-events-none absolute right-full mr-2.5 items-center whitespace-nowrap rounded-lg border border-emerald-400/40 bg-[#2a2137] px-2.5 py-1 text-xs font-semibold text-[#ffffff] shadow-md opacity-0 translate-x-1 transition-[opacity,transform] duration-200 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0"
          >
            WhatsApp Us
          </span>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            className="animate-attention-bounce-delayed relative overflow-visible inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#15803D]/95 backdrop-blur-sm text-white ring-1 ring-white/25 shadow-md transition-[transform,background-color,box-shadow] duration-200 hover:bg-[#166534] hover:shadow-lg active:scale-95"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-1 -right-1 flex h-2.5 w-2.5"
            >
              <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
              <span className="animate-gentle-blink relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-300 ring-2 ring-[#ffffff]" />
            </span>
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.76 14.01c-.24.68-1.4 1.3-1.94 1.38-.49.07-1.12.1-1.81-.11-.42-.13-.96-.31-1.64-.61-2.88-1.24-4.76-4.14-4.9-4.33-.14-.19-1.17-1.56-1.17-2.97 0-1.41.74-2.1 1-2.39.26-.29.57-.36.76-.36.19 0 .38 0 .55.01.18.01.42-.07.65.49.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.19-.15.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.58.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.41.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.64-.14.26.1 1.67.79 1.95.93.29.14.48.22.55.34.07.12.07.7-.17 1.38Z" />
            </svg>
          </a>
        </div>
      )}
    </aside>
  );
}
