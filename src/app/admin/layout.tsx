import { AdminShell, type AdminNavBadges } from "@/components/AdminShell";
import { verifyAdminSession } from "@/lib/auth/admin-guard";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let badges: AdminNavBadges | undefined;
  const auth = await verifyAdminSession({ requireAal2: false });

  if (auth.ok) {
    const [enqRes, outboxRes] = await Promise.all([
      auth.supabase
        .from("admission_enquiries")
        .select("id", { count: "exact", head: true })
        .eq("status", "NEW"),
      auth.supabase
        .from("email_outbox")
        .select("id", { count: "exact", head: true })
        .in("status", ["FAILED", "DEAD_LETTER"]),
    ]);

    badges = {
      newEnquiries: enqRes.count ?? 0,
      failedOutbox: outboxRes.count ?? 0,
    };
  }

  return <AdminShell badges={badges}>{children}</AdminShell>;
}
