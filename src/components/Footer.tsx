import Link from "next/link";
import {
  Clock,
  FileCheck2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import type { SchoolSettings } from "@/lib/types";
import {
  formatDisplayAddress,
  isPlaceholderValue,
  normalizeTelHref,
} from "@/lib/utils";
import { SchoolLogo } from "./SchoolLogo";

export function Footer({ settings }: { settings: SchoolSettings }) {
  const whatsappDigits = isPlaceholderValue(settings.whatsapp_number)
    ? ""
    : settings.whatsapp_number.replace(/\D/g, "");
  const whatsappUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits}`
    : "";

  const displayAddress = formatDisplayAddress(settings.address_line);

  const hasValidPhone =
    !isPlaceholderValue(settings.phone) &&
    normalizeTelHref(settings.phone) !== "";
  const phoneTelHref = hasValidPhone ? normalizeTelHref(settings.phone) : "";
  const phoneDigits = hasValidPhone ? settings.phone.replace(/\D/g, "") : "";
  const showLandline =
    !phoneDigits.endsWith("06755221029") && !phoneDigits.endsWith("6755221029");

  const trimmedEmail = settings.email?.trim() ?? "";
  const hasValidEmail =
    !isPlaceholderValue(trimmedEmail) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);

  return (
    <footer className="border-t border-[#0B1F3D] bg-[#102B52] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 pb-[max(3rem,env(safe-area-inset-bottom))] pt-12 sm:px-6 sm:pt-14 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Column 1: Identity */}
          <div className="flex flex-col gap-4 md:col-span-5">
            <div className="flex items-center gap-3.5">
              <SchoolLogo
                logoUrl={settings.logo_url}
                schoolName={settings.school_name}
                size="lg"
              />
              <div>
                <h2
                  translate="no"
                  className="font-heading text-xl font-extrabold tracking-tight text-white"
                >
                  {settings.school_name}
                </h2>
                <p className="text-xs font-semibold text-[#F4D08A]">
                  Affiliated to CBSE, New Delhi • Est. {settings.established_year} •{" "}
                  {settings.classes_offered}
                </p>
              </div>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-slate-300">
              Dedicated to nurturing strong academic foundations and ethical
              values for learners from Pre-Nursery to Class X in Khordha,
              Odisha.
            </p>
            <div>
              <Link
                href="/mandatory-public-disclosure"
                className="group sps-btn sps-btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D9A441] px-4 py-2 text-xs font-bold text-[#102B52] hover:bg-[#e5b354]"
              >
                <FileCheck2
                  className="h-4 w-4 transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:scale-110 motion-safe:group-hover:-rotate-3"
                  aria-hidden="true"
                />
                <span>CBSE Mandatory Public Disclosure</span>
              </Link>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="md:col-span-3">
            <h3 className="font-heading text-sm font-semibold text-white">
              Explore School
            </h3>
            <ul className="mt-4 flex flex-col gap-1 text-sm">
              {[
                { href: "/about", label: "About Us" },
                { href: "/academics", label: "Academics" },
                { href: "/facilities", label: "Facilities" },
                { href: "/activities", label: "Activities" },
                { href: "/gallery", label: "Campus Gallery" },
                { href: "/news", label: "News & Notices" },
                { href: "/calendar", label: "Academic Calendar" },
                { href: "/admissions", label: "Admissions" },
                { href: "/admissions/enquiry", label: "Admission Enquiry" },
                { href: "/admissions/status", label: "Track Application" },
                { href: "/contact", label: "Contact Us" },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-11 items-center py-2 text-slate-300 transition-colors duration-150 hover:text-[#D9A441]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: School Office */}
          <div className="md:col-span-4">
            <h3 className="font-heading text-sm font-semibold text-white">
              School Office
            </h3>
            <ul className="mt-4 flex flex-col gap-3.5 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#D9A441]"
                  aria-hidden="true"
                />
                <span>{displayAddress}</span>
              </li>
              {!isPlaceholderValue(settings.office_hours) && (
                <li className="flex items-start gap-2.5">
                  <Clock
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#D9A441]"
                    aria-hidden="true"
                  />
                  <span>{settings.office_hours}</span>
                </li>
              )}
              <li className="group flex items-start gap-2.5">
                <Phone
                  className="mt-3 h-4 w-4 shrink-0 text-[#D9A441] transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:-rotate-12"
                  aria-hidden="true"
                />
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {hasValidPhone && (
                    <a
                      href={phoneTelHref}
                      className="sps-btn inline-flex min-h-11 items-center hover:text-white"
                    >
                      {settings.phone.trim()}
                    </a>
                  )}
                  {hasValidPhone && showLandline && (
                    <span className="text-slate-400" aria-hidden="true">
                      •
                    </span>
                  )}
                  {showLandline && (
                    <a
                      href="tel:06755221029"
                      className="sps-btn inline-flex min-h-11 items-center hover:text-white"
                    >
                      06755-221029
                    </a>
                  )}
                </div>
              </li>
              {hasValidEmail && (
                <li className="group flex items-center gap-2.5">
                  <Mail
                    className="h-4 w-4 shrink-0 text-[#D9A441] transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:scale-110"
                    aria-hidden="true"
                  />
                  <a
                    href={`mailto:${trimmedEmail}`}
                    className="sps-btn inline-flex min-h-11 items-center break-all hover:text-white"
                  >
                    {trimmedEmail}
                  </a>
                </li>
              )}
              {whatsappUrl && (
                <li>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group sps-btn inline-flex min-h-11 items-center gap-2 font-medium text-emerald-300 hover:text-emerald-200"
                  >
                    <MessageCircle
                      className="h-4 w-4 transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:scale-110"
                      aria-hidden="true"
                    />
                    <span>Message on WhatsApp</span>
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 text-center text-xs text-slate-300 sm:flex-row sm:text-left">
          <p>
            © {new Date().getFullYear()} {settings.school_name}, Khordha, Odisha.
            All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 sm:justify-end">
            <Link
              href="/privacy-policy"
              className="sps-btn inline-flex min-h-11 items-center hover:text-white"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="sps-btn inline-flex min-h-11 items-center hover:text-white"
            >
              Terms of Use
            </Link>
            <Link
              href="/mandatory-public-disclosure"
              className="sps-btn inline-flex min-h-11 items-center hover:text-white"
            >
              Public Disclosure
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
