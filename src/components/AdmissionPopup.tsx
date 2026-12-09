"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  Phone,
  Sparkles,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { isPlaceholderValue, normalizeTelHref } from "@/lib/utils";

const STORAGE_KEY = "sps_admission_popup_2027_28_dismissed";

const HIGHLIGHTS = ["English Medium", "Campus Visit", "No Online Fee"] as const;

export function AdmissionPopup({
  phone,
  whatsappNumber,
  logoUrl = "/school-assets/logo.jpg",
}: {
  phone: string;
  whatsappNumber: string;
  logoUrl?: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === "1") {
        return;
      }
    } catch {
      // Ignore storage access errors in restricted contexts
    }

    const timer = window.setTimeout(() => {
      setOpen(true);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, []);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      try {
        window.sessionStorage.setItem(STORAGE_KEY, "1");
      } catch {
        // Ignore storage errors
      }
    }
  };

  const telHref = !isPlaceholderValue(phone) ? normalizeTelHref(phone) : "";
  const waDigits = !isPlaceholderValue(whatsappNumber)
    ? whatsappNumber.replace(/\D/g, "")
    : "";
  const waHref = waDigits
    ? `https://wa.me/${waDigits.length === 10 ? `91${waDigits}` : waDigits}`
    : "";
  const hasBothContacts = Boolean(telHref && waHref);

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Admissions Open • 2027–28"
      className="max-w-md border-[#dcdde3] bg-[#ffffff]"
    >
      <div className="min-h-0 flex-1 overflow-y-auto bg-[#ffffff] p-4 sm:p-5 space-y-3.5">
        {/* Visual Ad Spotlight */}
        <div className="relative overflow-hidden rounded-2xl border border-[#f29a1f]/55 bg-gradient-to-br from-[#2a2137] via-[#13325F] to-[#1e2130] p-5 text-center text-white shadow-md">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 left-1/2 h-36 w-36 -translate-x-1/2 rounded-full bg-[#f29a1f]/25 blur-2xl"
          />

          <div className="relative flex flex-col items-center">
            <div className="animate-float-slow mb-3 h-20 w-20 overflow-hidden rounded-full border-2 border-[#f29a1f] bg-white p-1 shadow-[0_8px_24px_rgba(217,164,65,0.28)]">
              <Image
                src={logoUrl}
                alt="Sigma Public School Crest"
                width={80}
                height={80}
                className="h-full w-full rounded-full object-contain"
              />
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f29a1f] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#2a2137]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Session 2027–28</span>
            </span>

            <h3 className="mt-2.5 font-heading text-xl font-extrabold tracking-tight sm:text-2xl">
              Pre-Nursery to Class X
            </h3>
            <p className="mt-1 text-xs font-medium text-slate-200">
              CBSE Affiliated • Khordha, Odisha (Est. 1994)
            </p>
          </div>
        </div>

        {/* Compact Highlight Chips */}
        <div className="grid grid-cols-3 gap-2 text-center">
          {HIGHLIGHTS.map((item) => (
            <div
              key={item}
              className="flex items-center justify-center gap-1 rounded-xl border border-[#dcdde3] bg-[#ffffff] px-2 py-2 text-[11px] font-bold text-[#2a2137]"
            >
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0 text-[#c93418]"
                aria-hidden="true"
              />
              <span className="truncate">{item}</span>
            </div>
          ))}
        </div>

        {/* Focused Actions */}
        <div className="flex flex-col gap-2 pt-0.5">
          <Link
            href="/admissions#enquiry-form"
            onClick={() => handleOpenChange(false)}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#d98212] bg-[#f29a1f] px-5 py-2.5 text-sm font-bold text-[#2a2137] shadow-sm transition-[background-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#e5b354] active:scale-[0.98]"
          >
            <span>Enquire Now</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          {(telHref || waHref) && (
            <div
              className={`grid gap-2 ${
                hasBothContacts ? "grid-cols-2" : "grid-cols-1"
              }`}
            >
              {telHref && (
                <a
                  href={telHref}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#1e2130] bg-[#2a2137] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#c93418]"
                >
                  <Phone
                    className="h-3.5 w-3.5 text-[#f29a1f]"
                    aria-hidden="true"
                  />
                  <span>Call Office</span>
                </a>
              )}
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-600"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            className="mt-0.5 inline-flex min-h-[36px] w-full items-center justify-center rounded-lg text-xs font-semibold text-[#5e606b] transition-colors hover:text-[#2a2137] cursor-pointer"
          >
            Maybe Later
          </button>
        </div>
      </div>
    </Dialog>
  );
}
