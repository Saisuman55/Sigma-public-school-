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
import { SchoolLogo } from "./SchoolLogo";

export function Footer({ settings }: { settings: SchoolSettings }) {
  const whatsappDigits = settings.whatsapp_number.replace(/\D/g, "");
  const whatsappUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits}`
    : "";

  return (
    <footer className="border-t border-slate-200 bg-[#102B52] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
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
                  Est. {settings.established_year} • {settings.classes_offered}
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
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D9A441] px-4 py-2 text-xs font-bold text-[#102B52] transition-[background-color,transform] duration-150 hover:bg-[#e5b354] active:scale-[0.98]"
              >
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                <span>CBSE Mandatory Public Disclosure</span>
              </Link>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="md:col-span-3">
            <h3 className="font-heading text-sm font-semibold text-white">
              Explore School
            </h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm md:grid-cols-1">
              {[
                { href: "/about", label: "About Us" },
                { href: "/academics", label: "Academics" },
                { href: "/facilities", label: "Facilities" },
                { href: "/activities", label: "Activities" },
                { href: "/gallery", label: "Campus Gallery" },
                { href: "/news", label: "News & Notices" },
                { href: "/admissions", label: "Admissions" },
                { href: "/contact", label: "Contact Us" },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-block py-0.5 text-slate-300 transition-colors duration-150 hover:text-[#D9A441]"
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
                <span>{settings.address_line}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#D9A441]"
                  aria-hidden="true"
                />
                <span>{settings.office_hours}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone
                  className="h-4 w-4 shrink-0 text-[#D9A441]"
                  aria-hidden="true"
                />
                {settings.phone ? (
                  <a
                    href={`tel:${settings.phone}`}
                    className="transition-colors duration-150 hover:text-white"
                  >
                    {settings.phone}
                  </a>
                ) : (
                  <span className="text-slate-400">
                    To be updated by School Office
                  </span>
                )}
              </li>
              <li className="flex items-center gap-2.5">
                <Mail
                  className="h-4 w-4 shrink-0 text-[#D9A441]"
                  aria-hidden="true"
                />
                {settings.email ? (
                  <a
                    href={`mailto:${settings.email}`}
                    className="break-all transition-colors duration-150 hover:text-white"
                  >
                    {settings.email}
                  </a>
                ) : (
                  <span className="text-slate-400">
                    To be updated by School Office
                  </span>
                )}
              </li>
              {whatsappUrl && (
                <li>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-2 font-medium text-emerald-300 transition-colors duration-150 hover:text-emerald-200"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Message on WhatsApp</span>
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-slate-300 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {settings.school_name}, Khordha, Odisha.
            All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/privacy-policy"
              className="transition-colors duration-150 hover:text-white"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="transition-colors duration-150 hover:text-white"
            >
              Terms of Use
            </Link>
            <Link
              href="/mandatory-public-disclosure"
              className="transition-colors duration-150 hover:text-white"
            >
              Public Disclosure
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
