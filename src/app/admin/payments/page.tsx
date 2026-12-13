import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminPaymentDashboardClient } from "@/components/AdminPaymentDashboardClient";
import {
  PAYMENT_ADMIN_ROLES,
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";
import {
  fetchAdminPaymentAlerts,
  fetchAdminPaymentOrders,
} from "@/lib/payments/admin-payments";
import { resolveActivePaymentRuntime } from "@/lib/payments/upi-gateway";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsDashboardPage() {
  const guard = await requireStrictPaymentPage(PAYMENT_VIEW_ROLES);
  if (!guard.ok) redirect(guard.redirectTo);

  const [orders, alerts] = await Promise.all([
    fetchAdminPaymentOrders(guard.auth.supabase, 500),
    fetchAdminPaymentAlerts(guard.auth.supabase, 50),
  ]);

  const runtime = resolveActivePaymentRuntime();
  const canManageAlerts = PAYMENT_ADMIN_ROLES.includes(guard.auth.role);

  return (
    <AdminShell>
      <AdminPaymentDashboardClient
        orders={orders}
        alerts={alerts}
        defaultEnv={runtime.environment}
        canManageAlerts={canManageAlerts}
      />
    </AdminShell>
  );
}
