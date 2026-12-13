"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  ExternalLink,
  FileBarChart2,
  FileCheck2,
  FileSearch,
  FolderCheck,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Receipt,
  Scale,
  Settings,
  Shield,
  Sliders,
  UserCheck,
  Webhook,
  XCircle,
} from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

const ADMIN_LINKS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/enquiries", label: "Admission Enquiries", icon: Inbox },
  { href: "/admin/notices", label: "Notices, Events & Gallery", icon: Bell },
  { href: "/admin/disclosure", label: "Public Disclosure", icon: FileCheck2 },
  { href: "/admin/settings", label: "School Settings", icon: Settings },
  { href: "/admin/team", label: "Team, Outbox & Audit", icon: Shield },
];

const ADMISSION_LINKS = [
  { href: "/admin/admissions", label: "Admission Dashboard", icon: ClipboardList },
  { href: "/admin/admissions/purchased", label: "Admission Form Purchases", icon: Receipt },
  { href: "/admin/admissions/submitted", label: "Submitted Applications", icon: FileCheck2 },
  { href: "/admin/admissions/documents", label: "Uploaded Documents", icon: FileSearch },
  { href: "/admin/admissions/verification", label: "Original Verification", icon: FolderCheck },
  { href: "/admin/admissions/clarification", label: "Awaiting Clarification", icon: AlertCircle },
  { href: "/admin/admissions/decisions", label: "Admission Decisions", icon: UserCheck },
  { href: "/admin/payments/transactions", label: "Form Fee Transactions", icon: CreditCard },
];

const PAYMENT_LINKS = [
  { href: "/admin/payments", label: "Payment Dashboard", icon: CreditCard },
  { href: "/admin/payments/transactions", label: "All Transactions", icon: ClipboardList },
  { href: "/admin/payments/pending", label: "Pending Payments", icon: Clock },
  { href: "/admin/payments/successful", label: "Successful Payments", icon: CheckCircle2 },
  { href: "/admin/payments/under-review", label: "Under Review", icon: AlertCircle },
  { href: "/admin/payments/failed", label: "Failed / Expired", icon: XCircle },
  { href: "/admin/payments/reconciliation", label: "Manual Reconciliation", icon: Scale },
  { href: "/admin/payments/webhooks", label: "Webhook Monitoring", icon: Webhook },
  { href: "/admin/payments/gateway", label: "Gateway Health", icon: Activity },
  { href: "/admin/payments/reports", label: "Payment Reports", icon: FileBarChart2 },
  { href: "/admin/payments/settings", label: "Payment Settings", icon: Sliders },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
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
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sps-btn flex min-h-[46px] items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                active
                  ? "bg-[#D9A441] text-[#102B52] font-bold shadow-xs"
                  : isMobileDrawer
                    ? "text-[#1E2A3A] hover:bg-[#D4CCB9]"
                    : "text-slate-200 hover:bg-white/10"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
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
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sps-btn flex min-h-[42px] items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-medium ${
                active
                  ? "bg-[#D9A441] text-[#102B52] font-bold shadow-xs"
                  : isMobileDrawer
                    ? "text-[#1E2A3A] hover:bg-[#D4CCB9]"
                    : "text-slate-200 hover:bg-white/10"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="pt-4 pb-1 px-3">
          <p
            className={`text-[10px] font-bold uppercase tracking-wider ${
              isMobileDrawer ? "text-[#4A586E]" : "text-[#E8C57B]"
            }`}
          >
            Payment Management
          </p>
        </div>

        {PAYMENT_LINKS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sps-btn flex min-h-[42px] items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-medium ${
                active
                  ? "bg-[#D9A441] text-[#102B52] font-bold shadow-xs"
                  : isMobileDrawer
                    ? "text-[#1E2A3A] hover:bg-[#D4CCB9]"
                    : "text-slate-200 hover:bg-white/10"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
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
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-[#0B1F3D] bg-[#102B52] px-4 py-3 text-white lg:hidden">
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
      <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col border-r border-[#B3AA96] bg-[#102B52] text-white">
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
