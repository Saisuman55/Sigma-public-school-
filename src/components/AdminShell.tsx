"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ExternalLink,
  FileCheck2,
  Inbox,
  LogOut,
  Settings,
} from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

const ADMIN_LINKS = [
  { href: "/admin/enquiries", label: "Admission Enquiries", icon: Inbox },
  { href: "/admin/settings", label: "School Settings", icon: Settings },
  { href: "/admin/disclosure", label: "Public Disclosure", icon: FileCheck2 },
  { href: "/admin/notices", label: "Notices, Events & Gallery", icon: Bell },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const handleSignOut = async () => {
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col md:flex-row">
      <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-slate-200 bg-[#102B52] text-white">
        <div className="p-5 border-b border-white/15">
          <p className="text-xs font-bold uppercase tracking-wider text-[#D9A441]">
            Website CMS
          </p>
          <h1 className="mt-1 font-heading text-base font-bold">
            Sigma Public School
          </h1>
          <p className="text-xs text-slate-300">Khordha • Pre-Nursery to X</p>
        </div>

        <nav aria-label="Admin navigation" className="p-3 space-y-1">
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-[#D9A441] text-[#102B52] font-bold"
                    : "text-slate-200 hover:bg-white/10"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 mt-auto border-t border-white/15 space-y-2">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-xl border border-white/20 px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-white/10"
          >
            <span>View Public Website</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-red-200 hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 p-5 sm:p-8 max-w-6xl">{children}</div>
    </div>
  );
}
