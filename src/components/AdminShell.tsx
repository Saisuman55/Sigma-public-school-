"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertCircle,
  Bell,
  ClipboardList,
  ExternalLink,
  FileCheck2,
  FileSearch,
  FolderCheck,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Receipt,
  Settings,
  Shield,
  UserCheck,
} from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

const ADMIN_LINKS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/enquiries", label: "Enquiries Only", icon: Inbox },
  { href: "/admin/notices", label: "Notices, Events & Gallery", icon: Bell },
  { href: "/admin/disclosure", label: "Public Disclosure", icon: FileCheck2 },
  { href: "/admin/settings", label: "School Settings", icon: Settings },
  { href: "/admin/team", label: "Team, Outbox & Audit", icon: Shield },
];

const ADMISSION_LINKS = [
  { href: "/admin/admissions", label: "Admission Dashboard", icon: ClipboardList },
  { href: "/admin/admissions/purchased", label: "Incomplete / Draft Forms", icon: Receipt },
  { href: "/admin/admissions/submitted", label: "Submitted Applications", icon: FileCheck2 },
  { href: "/admin/admissions/documents", label: "Uploaded Documents", icon: FileSearch },
  { href: "/admin/admissions/verification", label: "Original Verification", icon: FolderCheck },
  { href: "/admin/admissions/clarification", label: "Awaiting Clarification", icon: AlertCircle },
  { href: "/admin/admissions/decisions", label: "Admission Decisions", icon: UserCheck },
];

export interface AdminNavBadges {
  newEnquiries?: number;
  pendingVerifications?: number;
  failedOutbox?: number;
}

export function AdminShell({
  children,
  badges,
}: {
  children: React.ReactNode;
  badges?: AdminNavBadges;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const handleSignOut = async () => {
    setSigningOut(true);
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/admin/login");
    router.refresh();
  };

  const navContent = (isMobileDrawer: boolean) => (
    <>
      <nav aria-label={isMobileDrawer ? "Mobile admin navigation" : "Admin navigation"} className="p-3 space-y-1">
        {ADMIN_LINKS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          const badgeCount =
            item.href === "/admin/enquiries"
              ? badges?.newEnquiries ?? 0
              : item.href === "/admin/team"
                ? badges?.failedOutbox ?? 0
                : 0;
          const isAlertBadge = item.href === "/admin/team" && badgeCount > 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sps-btn flex min-h-[46px] items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                active
                  ? "bg-[#D9A441] text-[#102B52] font-bold shadow-xs"
                  : isMobileDrawer
                    ? "text-[#1E2A3A] hover:bg-[#D4CCB9]"
                    : "text-slate-200 hover:bg-white/10"
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {badgeCount > 0 && (
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isAlertBadge
                      ? "bg-red-600 text-white"
                      : active
                        ? "bg-[#102B52] text-[#F4D08A]"
                        : "bg-[#D9A441]/20 text-[#F4D08A]"
                  }`}
                >
                  {badgeCount > 99 ? "99+" : badgeCount}
                </span>
              )}
            </Link>
          );
        })}

        <div className="pt-4 pb-1 px-3">
          <p
            className={`text-[10px] font-bold uppercase tracking-wider ${
              isMobileDrawer ? "text-[#4A586E]" : "text-[#E8C57B]"
            }`}
          >
            Admission Management
          </p>
        </div>

        {ADMISSION_LINKS.map((item) => {
          const Icon = item.icon;
          const isExactSubMatch = ADMISSION_LINKS.some((l) => l.href === pathname);
          const active =
            pathname === item.href ||
            (!isExactSubMatch &&
              pathname.startsWith("/admin/admissions/") &&
              item.href === "/admin/admissions/submitted");
          const badgeCount =
            item.href === "/admin/admissions/verification"
              ? badges?.pendingVerifications ?? 0
              : 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sps-btn flex min-h-[46px] items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                active
                  ? "bg-[#D9A441] text-[#102B52] font-bold shadow-xs"
                  : isMobileDrawer
                    ? "text-[#1E2A3A] hover:bg-[#D4CCB9]"
                    : "text-slate-200 hover:bg-white/10"
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {badgeCount > 0 && (
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    active
                      ? "bg-[#102B52] text-[#F4D08A]"
                      : "bg-[#D9A441]/20 text-[#F4D08A]"
                  }`}
                >
                  {badgeCount > 99 ? "99+" : badgeCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div
        className={`p-3 mt-auto border-t space-y-2 ${
          isMobileDrawer ? "border-[#B3AA96]" : "border-white/15"
        }`}
      >
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className={`sps-btn flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 py-2 text-xs font-semibold ${
            isMobileDrawer
              ? "border-[#9E947E] bg-[#D4CCB9] text-[#102B52] hover:bg-[#C2CEE0]"
              : "border-white/20 text-slate-100 hover:bg-white/10"
          }`}
        >
          <span>View Public Website</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          aria-busy={signingOut}
          className={`sps-btn flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-60 cursor-pointer ${
            isMobileDrawer
              ? "border border-red-300 bg-red-50 text-red-700 hover:bg-red-100"
              : "text-red-200 hover:bg-white/10"
          }`}
        >
          {signingOut ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{signingOut ? "Signing Out…" : "Sign Out"}</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-dvh bg-[#D5CDBE] flex flex-col lg:flex-row">
      {/* Mobile Admin Top Bar */}
      <header className="no-print sticky top-0 z-40 flex items-center justify-between border-b border-[#0B1F3D] bg-[#102B52] px-4 py-3 text-white lg:hidden">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#D9A441]">
            Website CMS
          </p>
          <h1 className="truncate font-heading text-sm font-bold">
            Sigma Public School
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open admin menu"
          aria-expanded={drawerOpen}
          className="sps-btn-icon inline-flex size-11 items-center justify-center rounded-xl border-2 border-[#D9A441]/75 bg-[#16345E] text-[#F6D58E] cursor-pointer"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {/* Mobile Admin Drawer */}
      <Sheet
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="Admin CMS Menu"
      >
        <div className="flex h-full flex-col">{navContent(true)}</div>
      </Sheet>

      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:overflow-y-auto shrink-0 flex-col border-r border-[#B3AA96] bg-[#102B52] text-white">
        <div className="p-5 border-b border-white/15">
          <p className="text-xs font-bold uppercase tracking-wider text-[#D9A441]">
            Website CMS
          </p>
          <h1 className="mt-1 font-heading text-base font-bold">
            Sigma Public School
          </h1>
          <p className="text-xs text-slate-300">Khordha • Pre-Nursery to X</p>
        </div>

        {navContent(false)}
      </aside>

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-6xl w-full">
        {children}
      </main>
    </div>
  );
}
