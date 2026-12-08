"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  GraduationCap,
  MessageCircle,
  Phone,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { isPlaceholderValue, normalizeTelHref } from "@/lib/utils";

const STORAGE_KEY = "sps_admission_popup_2027_28_dismissed";

export function AdmissionPopup({
  phone,
  whatsappNumber,
}: {
  phone: string;
  whatsappNumber: string;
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
    }, 1200);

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
      title="Admissions Open • Session 2027–28"
      subtitle="Sigma Public School, Khordha • Pre-Nursery to Class X"
      className="max-w-lg border-[#DBD5C9] bg-[#FAF8F4]"
    >
      <div className="min-h-0 flex-1 overflow-y-auto bg-[#FAF8F4] p-4 sm:p-6 space-y-4">
        <div className="rounded-xl border border-[#D9A441]/60 bg-[#102B52] p-4 text-white">
          <div className="flex items-start gap-3">
            <div className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#D9A441]/50 bg-[#16345E] text-[#D9A441]">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="inline-block rounded-full bg-[#D9A441] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#102B52]">
                Academic Session 2027–28
              </span>
              <h3 className="mt-2 font-heading text-lg font-bold leading-snug">
                Enquire Now for Pre-Nursery to Class X
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                Affiliated to CBSE, New Delhi • English-medium education in
                Khordha, Odisha (Est. 1994 • State NOC Approved / COR No. 13266).
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#DBD5C9] bg-[#EFECE4] p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#102B52]">
              <CalendarCheck
                className="h-3.5 w-3.5 text-[#9A6E1B]"
                aria-hidden="true"
              />
              <span>Age Criteria (School / RTE Norms)</span>
            </p>
            <p className="mt-1 text-xs font-semibold text-[#1E2A3A]">
              3+ Nursery • 4+ LKG • 5+ UKG (confirm Std-I norm with School
              Office)
            </p>
          </div>

          <div className="rounded-xl border border-[#DBD5C9] bg-[#EFECE4] p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#102B52]">
              Admission Process
            </p>
            <p className="mt-1 text-xs font-semibold text-[#1E2A3A]">
              Online Enquiry → Campus Visit &amp; Readiness Test
            </p>
          </div>
        </div>

        <p className="rounded-xl border border-[#DBD5C9] bg-[#EFECE4] px-3.5 py-2.5 text-xs font-medium text-[#102B52]">
          No fee or payment is collected online. Submit an enquiry to receive a
          reference number and callback from our School Office.
        </p>

        <div className="flex flex-col gap-2.5 pt-1">
          <Link
            href="/admissions#enquiry-form"
            onClick={() => handleOpenChange(false)}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#B8862D] bg-[#D9A441] px-5 py-2.5 text-sm font-bold text-[#102B52] shadow-sm transition-[background-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#e5b354] active:scale-[0.98]"
          >
            <span>Open Online Enquiry Form</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          {(telHref || waHref) && (
            <div
              className={`grid gap-2.5 ${
                hasBothContacts ? "grid-cols-2" : "grid-cols-1"
              }`}
            >
              {telHref && (
                <a
                  href={telHref}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border-2 border-[#0B1F3D] bg-[#102B52] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1D4F91]"
                >
                  <Phone
                    className="h-3.5 w-3.5 text-[#D9A441]"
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
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-600"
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
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#DBD5C9] bg-[#EFECE4] px-4 py-2 text-xs font-semibold text-[#102B52] hover:bg-[#E2DBCC] cursor-pointer"
          >
            Continue Browsing Website
          </button>
        </div>
      </div>
    </Dialog>
  );
}
