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

const HIGHLIGHTS = ["English Medium", "Campus Visit", "CBSE Curriculum"] as const;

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
      className="z-50 w-[calc(100vw-24px)] max-w-md max-h-[88dvh] border-[#DBD5C9] bg-[#FAF8F4]"
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#FAF8F4] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5 space-y-3.5">
        {/* Visual Ad Spotlight */}
        <div className="relative overflow-hidden rounded-2xl border border-[#D9A441]/55 bg-gradient-to-br from-[#102B52] via-[#13325F] to-[#0B1F3D] p-4 sm:p-5 text-center text-white shadow-md">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 left-1/2 h-36 w-36 -translate-x-1/2 rounded-full bg-[#D9A441]/25 blur-2xl"
          />

          <div className="relative flex flex-col items-center">
            <div className="motion-safe:animate-float-slow mb-2.5 sm:mb-3 h-16 w-16 sm:h-20 sm:w-20 overflow-hidden rounded-full border-2 border-[#D9A441] bg-white p-1 shadow-[0_8px_24px_rgba(217,164,65,0.28)]">
              <Image
                src={logoUrl}
                alt="Sigma Public School Crest"
                width={80}
                height={80}
                className="h-full w-full rounded-full object-contain"
              />
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D9A441] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#102B52]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Session 2027–28</span>
            </span>

            <h3 className="mt-2 font-heading text-xl font-extrabold tracking-tight sm:text-2xl">
              Pre-Nursery to Class X
            </h3>
            <p className="mt-1 text-xs font-medium text-slate-200">
              CBSE Affiliated • Khordha, Odisha (Est. 1994)
            </p>
          </div>
        </div>

        {/* Compact Highlight Chips */}
        <div className="flex flex-wrap justify-center gap-1.5 text-center sm:grid sm:grid-cols-3 sm:gap-2">
          {HIGHLIGHTS.map((item) => (
            <div
              key={item}
              className="flex items-center justify-center gap-1 rounded-xl border border-[#DBD5C9] bg-[#EFECE4] px-2.5 py-1.5 text-[11px] font-bold text-[#102B52]"
            >
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0 text-[#9A6E1B]"
                aria-hidden="true"
              />
              <span>{item}</span>
            </div>
          ))}
        </div>

        {/* Focused Actions */}
        <div className="flex flex-col gap-2 pt-0.5">
          <Link
            href="/admissions#admission-form"
            onClick={() => handleOpenChange(false)}
            className="group sps-btn sps-btn-primary inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#B8862D] bg-[#D9A441] px-5 py-2.5 text-sm font-bold text-[#102B52] shadow-sm hover:bg-[#e5b354]"
          >
            <span>Apply for Admission</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>

          {(telHref || waHref) && (
            <div className="flex flex-col gap-2 sm:flex-row">
              {telHref && (
                <a
                  href={telHref}
                  className={`group sps-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#0B1F3D] bg-[#102B52] px-3 py-2 text-xs font-bold text-white hover:bg-[#1D4F91] ${
                    hasBothContacts ? "sm:flex-1" : "w-full"
                  }`}
                >
                  <Phone
                    className="h-3.5 w-3.5 text-[#D9A441] transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:-rotate-12"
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
                  className={`group sps-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-600 ${
                    hasBothContacts ? "sm:flex-1" : "w-full"
                  }`}
                >
                  <MessageCircle
                    className="h-3.5 w-3.5 transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:scale-110"
                    aria-hidden="true"
                  />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            className="sps-btn mt-0.5 inline-flex min-h-11 w-full items-center justify-center rounded-lg text-xs font-semibold text-[#2B384A] hover:text-[#102B52] cursor-pointer"
          >
            Maybe Later
          </button>
        </div>
      </div>
    </Dialog>
  );
}
