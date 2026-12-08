"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ExternalLink,
  FileCheck2,
  Menu,
  MessageCircle,
  X,
} from "lucide-react";
import type { SchoolSettings } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SchoolLogo } from "./SchoolLogo";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/academics", label: "Academics" },
  { href: "/facilities", label: "Facilities" },
  { href: "/activities", label: "Activities" },
  { href: "/gallery", label: "Gallery" },
  { href: "/news", label: "Notices" },
  { href: "/admissions", label: "Admissions" },
  { href: "/contact", label: "Contact" },
];

export function Header({ settings }: { settings: SchoolSettings }) {
  const pathname = usePathname();
  const drawerRef = useRef<HTMLDialogElement>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const isAdminRoute = pathname.startsWith("/admin");

  const whatsappDigits = settings.whatsapp_number.replace(/\D/g, "");
  const whatsappUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits}`
    : "";

  const externalErpLinks = [
    { label: "Parent Portal", url: settings.external_erp_parent_url },
    { label: "Student Portal", url: settings.external_erp_student_url },
    { label: "Staff Portal", url: settings.external_erp_staff_url },
  ].filter((item) => item.url && item.url.trim().length > 0);

  const openDrawer = () => {
    const dialog = drawerRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => {
    const dialog = drawerRef.current;
    if (!dialog || !dialog.open) return;
    dialog.close();
    setIsDrawerOpen(false);
  };

  useEffect(() => {
    closeDrawer();
  }, [pathname]);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;

    const handleClose = () => setIsDrawerOpen(false);
    let pressedOutside = false;

    const isOutside = (e: PointerEvent) => {
      const panel = dialog.querySelector("[data-drawer-panel]");
      if (!panel) return false;
      const rect = panel.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        closeDrawer();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("close", handleClose);
    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);

    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  if (isAdminRoute) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md">
      {/* Top Institutional Strip */}
      <div className="bg-[#102B52] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6 lg:px-8">
          <p className="min-w-0 text-xs font-medium text-slate-200">
            <span>{settings.location_label}</span>
            <span className="mx-1.5 text-[#D9A441]" aria-hidden="true">
              •
            </span>
            <span>Est. {settings.established_year}</span>
            <span className="mx-1.5 text-[#D9A441]" aria-hidden="true">
              •
            </span>
            <span className="font-semibold text-white">
              {settings.classes_offered}
            </span>
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {externalErpLinks.map((erp) => (
              <a
                key={erp.label}
                href={erp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-white/25 px-2.5 py-1 text-xs font-medium text-slate-100 transition-colors duration-150 hover:bg-white/10"
              >
                <span>{erp.label}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            ))}

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[30px] items-center gap-1.5 rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white transition-colors duration-150 hover:bg-emerald-600"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            )}

            <Link
              href="/mandatory-public-disclosure"
              className="inline-flex min-h-[30px] items-center gap-1.5 rounded-md bg-[#D9A441] px-3 py-1 text-xs font-bold text-[#102B52] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#e5b354] active:scale-[0.98]"
            >
              <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mandatory Public Disclosure</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-3 rounded-lg">
          <SchoolLogo
            logoUrl={settings.logo_url}
            schoolName={settings.school_name}
            size="md"
          />
          <div className="min-w-0">
            <span
              translate="no"
              className="block truncate font-heading text-lg font-bold leading-tight text-[#102B52] sm:text-xl"
            >
              {settings.school_name}
            </span>
            <span className="block truncate text-xs font-medium text-slate-600">
              Khordha, Odisha • Est. {settings.established_year}
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-0.5 lg:flex"
        >
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150",
                  active
                    ? "bg-[#102B52] font-semibold text-white"
                    : "text-slate-700 hover:bg-slate-100 hover:text-[#1D4F91]"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={openDrawer}
            aria-label="Open navigation menu"
            aria-expanded={isDrawerOpen}
            aria-controls="mobile-nav-drawer"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#102B52] transition-[background-color,transform] duration-150 hover:bg-slate-50 active:scale-[0.96]"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Accessible Native Modal Mobile Drawer */}
      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        aria-label="Mobile navigation menu"
        className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-xs bg-transparent p-0"
      >
        <div
          data-drawer-panel
          className="flex h-full w-full flex-col border-l border-slate-200 bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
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
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close navigation menu"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors duration-150 hover:bg-slate-100"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav
            aria-label="Mobile navigation"
            className="flex flex-1 flex-col gap-1 overflow-y-auto p-4"
          >
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-[44px] items-center rounded-xl px-4 py-2.5 text-sm font-medium transition-colors duration-150",
                    active
                      ? "bg-[#102B52] font-semibold text-white"
                      : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}

            <div className="mt-4 flex flex-col gap-2.5 border-t border-slate-200 pt-4">
              <Link
                href="/mandatory-public-disclosure"
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#D9A441] px-4 py-2.5 text-sm font-bold text-[#102B52] transition-colors duration-150 hover:bg-[#e5b354]"
              >
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                <span>Mandatory Public Disclosure</span>
              </Link>
              <Link
                href="/admissions"
                className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#102B52] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1D4F91]"
              >
                Admission Enquiry
              </Link>
            </div>
          </nav>
        </div>
      </dialog>
    </header>
  );
}
