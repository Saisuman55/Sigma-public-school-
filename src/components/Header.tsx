"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  ExternalLink,
  FileCheck2,
  Menu,
  MessageCircle,
  Phone,
} from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import type { SchoolSettings } from "@/lib/types";
import {
  cn,
  isPlaceholderValue,
  isSafeLinkUrl,
  normalizeTelHref,
} from "@/lib/utils";
import { SchoolLogo } from "./SchoolLogo";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/academics", label: "Academics" },
  { href: "/facilities", label: "Facilities" },
  { href: "/activities", label: "Activities" },
  { href: "/gallery", label: "Gallery" },
  { href: "/news", label: "Notices" },
  { href: "/contact", label: "Contact" },
];

export function Header({ settings }: { settings: SchoolSettings }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  const isAdminRoute = pathname.startsWith("/admin");

  const whatsappDigits = isPlaceholderValue(settings.whatsapp_number)
    ? ""
    : settings.whatsapp_number.replace(/\D/g, "");
  const whatsappUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits}`
    : "";

  const externalErpLinks = [
    { label: "Parent Portal", url: settings.external_erp_parent_url },
    { label: "Student Portal", url: settings.external_erp_student_url },
    { label: "Staff Portal", url: settings.external_erp_staff_url },
  ].filter((item) => isSafeLinkUrl(item.url));

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useLayoutEffect(() => {
    if (isAdminRoute) return;
    const header = headerRef.current;
    if (!header) return;

    let hasAlignedHash = false;

    const syncHeaderHeight = () => {
      const height = header.getBoundingClientRect().height;
      if (height > 0) {
        document.documentElement.style.setProperty(
          "--site-header-height",
          `${Math.ceil(height)}px`
        );
      }

      if (!hasAlignedHash) {
        hasAlignedHash = true;
        const rawHash = window.location.hash;
        if (rawHash && rawHash.length > 1) {
          try {
            const targetId = decodeURIComponent(rawHash.slice(1));
            const targetEl = document.getElementById(targetId);
            if (targetEl) {
              targetEl.scrollIntoView({ behavior: "instant" });
            }
          } catch {
            // Ignore malformed hash fragments
          }
        }
      }
    };

    syncHeaderHeight();

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        syncHeaderHeight();
      });
      observer.observe(header);
    }

    return () => {
      observer?.disconnect();
      document.documentElement.style.removeProperty("--site-header-height");
    };
  }, [isAdminRoute, pathname]);

  if (isAdminRoute) {
    return null;
  }

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 w-full border-b border-[#0B1F3D] bg-[#102B52]/95 text-white backdrop-blur-md shadow-[0_6px_20px_rgba(11,31,61,0.18)]"
    >
      {/* Thin Royal Navy Top Utility Bar */}
      <div className="bg-[#102B52] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 py-1 sm:px-6 sm:py-1.5 lg:px-8">
          <p className="flex min-w-0 max-w-full flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-medium text-slate-200 sm:text-xs">
            <span className="truncate">{settings.location_label}</span>
            <span className="hidden text-[#D9A441] sm:inline" aria-hidden="true">
              •
            </span>
            <span className="hidden sm:inline">
              Est. {settings.established_year}
            </span>
            <span className="text-[#D9A441]" aria-hidden="true">
              •
            </span>
            <span className="font-semibold text-white">
              {settings.classes_offered}
            </span>
          </p>

          <div className="flex max-w-full flex-wrap items-center gap-1.5 sm:gap-2">
            {externalErpLinks.map((erp) => (
              <a
                key={erp.label}
                href={erp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group sps-btn inline-flex min-h-11 items-center gap-1 rounded-md border border-white/25 px-2.5 py-1 text-[11px] font-medium text-slate-100 hover:bg-white/10 sm:text-xs"
              >
                <span>{erp.label}</span>
                <ExternalLink
                  className="h-3 w-3 shrink-0 transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
            ))}

            <Link
              href="/admissions/apply"
              className="group sps-btn sps-btn-primary inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#F4D08A] bg-[#D9A441] px-2.5 py-1 text-[11px] font-bold text-[#102B52] shadow-xs hover:bg-[#E5B354] sm:text-xs"
            >
              <FileCheck2
                className="h-3.5 w-3.5 shrink-0 text-[#102B52] transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:scale-110"
                aria-hidden="true"
              />
              <span>Admission Form</span>
            </Link>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-600 sm:text-xs"
              >
                <MessageCircle
                  className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:scale-110"
                  aria-hidden="true"
                />
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Main Translucent Navbar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3 lg:px-6 xl:px-8">
        <Link
          href="/"
          className="group flex min-w-0 flex-1 items-center gap-2.5 rounded-xl sm:gap-3 lg:flex-initial lg:shrink-0"
        >
          <SchoolLogo
            logoUrl={settings.logo_url}
            schoolName={settings.school_name}
            size="lg"
          />
          <div className="min-w-0">
            <span
              translate="no"
              className="block truncate font-heading text-lg font-extrabold tracking-tight leading-tight text-white transition-colors group-hover:text-[#F6D58E] sm:text-2xl lg:overflow-visible lg:whitespace-nowrap lg:text-[22px] xl:text-[26px]"
            >
              {settings.school_name}
            </span>
            <span className="mt-0.5 block truncate text-[11px] font-semibold tracking-wide text-[#F4D08A] sm:text-xs lg:overflow-visible lg:whitespace-nowrap xl:text-[13px]">
              Affiliated to CBSE, New Delhi • Est. {settings.established_year}
            </span>
          </div>
        </Link>

        {/* Desktop Nav + Admissions CTA */}
        <div className="hidden items-center gap-3 xl:gap-5 lg:flex">
          <nav aria-label="Main navigation" className="flex items-center gap-3 xl:gap-4">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "whitespace-nowrap py-2 text-[13px] xl:text-sm transition-colors duration-150",
                    active
                      ? "border-b-2 border-[#D9A441] font-semibold text-[#F6D58E]"
                      : "border-b-2 border-transparent font-medium text-slate-100 hover:border-[#D9A441]/50 hover:text-white"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/admissions"
            className="group sps-btn sps-btn-primary inline-flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#F4D08A]/75 bg-[#1D4F91] px-2.5 xl:px-3.5 py-2 text-xs xl:text-sm font-bold text-white shadow-xs hover:border-[#F4D08A] hover:bg-[#235BA6]"
          >
            <span>Admission Enquiry</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* Mobile Menu Trigger */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            className="sps-btn-icon inline-flex size-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#D9A441]/75 bg-[#102B52] text-[#F6D58E] shadow-sm hover:bg-[#1D4F91] cursor-pointer"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile Navigation Sheet */}
      <Sheet
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="Mobile Navigation"
        headerLeft={
          <div className="flex min-w-0 items-center gap-2.5">
            <SchoolLogo
              logoUrl={settings.logo_url}
              schoolName={settings.school_name}
              size="sm"
            />
            <span
              translate="no"
              className="truncate font-heading text-sm font-bold text-[#102B52]"
            >
              {settings.school_name}
            </span>
          </div>
        }
      >
        <nav aria-label="Mobile navigation" className="flex flex-col gap-1 p-4">
          {[...NAV_LINKS, { href: "/admissions", label: "Admissions" }].map(
            (link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-[48px] items-center rounded-xl px-4 py-2.5 text-base font-medium active:scale-[0.98] motion-reduce:active:scale-100 transition-[background-color,transform] duration-150",
                    active
                      ? "border border-[#D9A441]/60 bg-[#C2CEE0] font-bold text-[#102B52]"
                      : "text-[#1E2A3A] hover:bg-[#D4CCB9]"
                  )}
                >
                  {link.label}
                </Link>
              );
            }
          )}

          <div className="mt-4 flex flex-col gap-2.5 border-t border-[#B3AA96] pt-4">
            <Link
              href="/mandatory-public-disclosure"
              className="group sps-btn sps-btn-primary flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#B8862D] bg-[#D9A441] px-4 py-2.5 text-sm font-bold text-[#102B52] hover:bg-[#e5b354]"
            >
              <FileCheck2
                className="h-4 w-4 transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:scale-110 motion-safe:group-hover:-rotate-3"
                aria-hidden="true"
              />
              <span>Mandatory Public Disclosure</span>
            </Link>
            <Link
              href="/admissions/apply"
              className="group sps-btn sps-btn-primary flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#102B52] bg-[#1D4F91] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#102B52]"
            >
              <FileCheck2
                className="h-4 w-4 text-[#F4D08A]"
                aria-hidden="true"
              />
              <span>Admission Form</span>
            </Link>
            <Link
              href="/admissions"
              className="sps-btn sps-btn-primary flex min-h-[48px] items-center justify-center rounded-xl bg-[#102B52] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1D4F91]"
            >
              Admission Enquiry
            </Link>
            {(!isPlaceholderValue(settings.phone) &&
              normalizeTelHref(settings.phone) !== "") ||
            whatsappUrl ? (
              <div
                className={cn(
                  "grid gap-2 pt-1",
                  !isPlaceholderValue(settings.phone) &&
                    normalizeTelHref(settings.phone) !== "" &&
                    whatsappUrl
                    ? "grid-cols-2"
                    : "grid-cols-1"
                )}
              >
                {!isPlaceholderValue(settings.phone) &&
                  normalizeTelHref(settings.phone) !== "" && (
                    <a
                      href={normalizeTelHref(settings.phone)}
                      className="group sps-btn flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#9E947E] bg-[#D4CCB9] px-3 py-2 text-xs font-bold text-[#102B52] hover:bg-[#C2CEE0]"
                    >
                      <Phone
                        className="h-3.5 w-3.5 transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:-rotate-12"
                        aria-hidden="true"
                      />
                      <span>Call Office</span>
                    </a>
                  )}
                <Link
              href="/admissions/apply"
              className="group sps-btn sps-btn-primary inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#F4D08A] bg-[#D9A441] px-2.5 py-1 text-[11px] font-bold text-[#102B52] shadow-xs hover:bg-[#E5B354] sm:text-xs"
            >
              <FileCheck2
                className="h-3.5 w-3.5 shrink-0 text-[#102B52] transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:scale-110"
                aria-hidden="true"
              />
              <span>Admission Form</span>
            </Link>

            {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group sps-btn flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-600"
                  >
                    <MessageCircle
                      className="h-3.5 w-3.5 transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:scale-110"
                      aria-hidden="true"
                    />
                    <span>WhatsApp</span>
                  </a>
                )}
              </div>
            ) : null}
          </div>
        </nav>
      </Sheet>
    </header>
  );
}
