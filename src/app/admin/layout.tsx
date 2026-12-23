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
    const canViewAdmissions = ["SUPER_ADMIN", "SCHOOL_ADMIN", "ADMISSION_OFFICER"].includes(
      auth.role
    );
    const [enqRes, verifRes, outboxRes] = await Promise.all([
      auth.supabase
        .from("admission_enquiries")
        .select("id", { count: "exact", head: true })
        .eq("status", "NEW"),
      canViewAdmissions
        ? auth.supabase
            .from("admission_applications")
            .select("id", { count: "exact", head: true })
            .in("physical_verification_status", [
              "pending",
              "not_started",
              "partially_verified",
            ])
        : Promise.resolve({ count: 0 }),
      auth.supabase
        .from("email_outbox")
        .select("id", { count: "exact", head: true })
        .in("status", ["FAILED", "DEAD_LETTER"]),
    ]);

    badges = {
      newEnquiries: enqRes.count ?? 0,
      pendingVerifications: verifRes.count ?? 0,
      failedOutbox: outboxRes.count ?? 0,
    };
  }

  return <AdminShell badges={badges}>{children}</AdminShell>;
}
