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
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          {/* Column 1: Identity */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <SchoolLogo
                logoUrl={settings.logo_url}
                schoolName={settings.school_name}
                size="md"
              />
              <div>
                <h2 className="font-heading text-lg font-bold text-white">
                  {settings.school_name}
                </h2>
                <p className="text-xs text-[#D9A441] font-medium">
                  Est. {settings.established_year} • {settings.classes_offered}
                </p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-300">
              Dedicated to nurturing strong academic foundations and ethical
              values for learners from Pre-Nursery to Class X in Khordha,
              Odisha.
            </p>
            <Link
              href="/mandatory-public-disclosure"
              className="inline-flex items-center gap-2 rounded-lg bg-[#D9A441] px-3.5 py-2 text-xs font-bold text-[#102B52] transition hover:bg-[#e5b354]"
            >
              <FileCheck2 className="h-4 w-4" />
              <span>CBSE Mandatory Public Disclosure</span>
            </Link>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-white">
              Explore School
            </h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              <li>
                <Link href="/about" className="hover:text-[#D9A441] transition">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/academics" className="hover:text-[#D9A441] transition">
                  Academics
                </Link>
              </li>
              <li>
                <Link href="/facilities" className="hover:text-[#D9A441] transition">
                  Facilities
                </Link>
              </li>
              <li>
                <Link href="/activities" className="hover:text-[#D9A441] transition">
                  Activities
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="hover:text-[#D9A441] transition">
                  Campus Gallery
                </Link>
              </li>
              <li>
                <Link href="/news" className="hover:text-[#D9A441] transition">
                  News & Notices
                </Link>
              </li>
              <li>
                <Link href="/admissions" className="hover:text-[#D9A441] transition">
                  Admissions
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#D9A441] transition">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Contact */}
          <div>
            <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-white">
              School Office
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-[#D9A441] mt-0.5" />
                <span>{settings.address_line}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-[#D9A441] mt-0.5" />
                <span>{settings.office_hours}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#D9A441]" />
                {settings.phone ? (
                  <a
                    href={`tel:${settings.phone}`}
                    className="hover:text-white transition"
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
                <Mail className="h-4 w-4 shrink-0 text-[#D9A441]" />
                {settings.email ? (
                  <a
                    href={`mailto:${settings.email}`}
                    className="hover:text-white transition"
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
                    className="inline-flex items-center gap-2 text-emerald-300 hover:text-emerald-200 transition font-medium"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Message on WhatsApp</span>
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {settings.school_name}, Khordha, Odisha.
            All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/privacy-policy" className="hover:text-white transition">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white transition">
              Terms of Use
            </Link>
            <Link
              href="/mandatory-public-disclosure"
              className="hover:text-white transition"
            >
              Public Disclosure
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
