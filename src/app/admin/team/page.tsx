import { requireAdminPage } from "@/lib/auth/admin-guard";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import {
  AdminTeamClient,
  type AdminUserRow,
  type AuditLogRow,
  type OutboxMonitorRow,
} from "@/components/AdminTeamClient";

export const dynamic = "force-dynamic";

export default async function AdminTeamPage() {
  const { role, userId, supabase } = await requireAdminPage([
    "SUPER_ADMIN",
    "SCHOOL_ADMIN",
  ]);

  const serviceClient = createServiceRoleClient();
  const reader = serviceClient ?? supabase;

  const [usersRes, outboxRes, auditRes] = await Promise.all([
    reader
      .from("admin_users")
      .select("id, email, full_name, role, is_active, auth_user_id, created_at")
      .order("created_at", { ascending: false }),
    reader
      .from("email_outbox")
      .select(
        "id, email_kind, recipient_email, subject, status, attempts, max_attempts, last_error, created_at, sent_at"
      )
      .order("created_at", { ascending: false })
      .limit(25),
    reader
      .from("admin_audit_logs")
      .select("id, actor_role, action, resource_type, resource_id, created_at")
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  return (
    <AdminTeamClient
      currentRole={role}
      currentUserId={userId}
      initialUsers={(usersRes.data as AdminUserRow[]) ?? []}
      initialOutbox={(outboxRes.data as OutboxMonitorRow[]) ?? []}
      initialAudits={(auditRes.data as AuditLogRow[]) ?? []}
    />
  );
}
