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
import { SchoolLogo } from "./SchoolLogo";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/academics", label: "Academics" },
  { href: "/facilities", label: "Facilities" },
  { href: "/activities", label: "Activities" },
  { href: "/gallery", label: "Gallery" },
  { href: "/news", label: "News & Notices" },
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
      {/* Top Utility & Identity Bar */}
      <div className="bg-[#102B52] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-slate-200">
            <span>{settings.location_label}</span>
            <span className="mx-1.5 text-[#D9A441]">•</span>
            <span>Est. {settings.established_year}</span>
            <span className="mx-1.5 text-[#D9A441]">•</span>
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
                className="inline-flex items-center gap-1 rounded-md border border-white/20 px-2.5 py-1 text-xs font-medium text-slate-100 transition hover:bg-white/10"
              >
                {erp.label}
                <ExternalLink className="h-3 w-3" />
              </a>
            ))}

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-emerald-500"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>
            )}

            <Link
              href="/mandatory-public-disclosure"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#D9A441] px-3 py-1 text-xs font-bold text-[#102B52] shadow-xs transition hover:bg-[#e5b354]"
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              <span>Mandatory Public Disclosure</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-lg focus-visible:outline-[#1D4F91]"
        >
          <SchoolLogo
            logoUrl={settings.logo_url}
            schoolName={settings.school_name}
            size="md"
          />
          <div>
            <span className="block font-heading text-lg font-bold leading-tight text-[#102B52] sm:text-xl">
              {settings.school_name}
            </span>
            <span className="block text-xs font-medium text-slate-500">
              Khordha, Odisha • Est. {settings.established_year}
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-[#102B52]/10 text-[#102B52] font-semibold"
                    : "text-slate-700 hover:bg-slate-100 hover:text-[#1D4F91]"
                }`}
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
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#102B52] hover:bg-slate-50"
          >
            <Menu className="h-5 w-5" />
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
          className="flex h-full w-full flex-col bg-white shadow-2xl border-l border-slate-200"
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <SchoolLogo
                logoUrl={settings.logo_url}
                schoolName={settings.school_name}
                size="sm"
              />
              <span className="font-heading text-sm font-bold text-[#102B52]">
                {settings.school_name}
              </span>
            </div>
            <button
              type="button"
              onClick={closeDrawer}
              autoFocus
              aria-label="Close navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto p-4 space-y-1">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`block rounded-xl px-4 py-3 text-sm font-medium transition ${
                    active
                      ? "bg-[#102B52] text-white font-semibold"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}

            <div className="pt-4 mt-4 border-t border-slate-200 space-y-2">
              <Link
                href="/mandatory-public-disclosure"
                className="flex items-center justify-center gap-2 rounded-xl bg-[#D9A441] px-4 py-3 text-sm font-bold text-[#102B52]"
              >
                <FileCheck2 className="h-4 w-4" />
                <span>Mandatory Public Disclosure</span>
              </Link>
              <Link
                href="/admissions"
                className="flex items-center justify-center rounded-xl bg-[#102B52] px-4 py-3 text-sm font-semibold text-white"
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
