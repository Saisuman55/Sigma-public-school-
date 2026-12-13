import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminPaymentReportsClient } from "@/components/AdminPaymentReportsClient";
import {
  PAYMENT_ADMIN_ROLES,
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";
import { getGatewayConfig } from "@/lib/payments/upi-gateway";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsReportsPage() {
  const guard = await requireStrictPaymentPage(PAYMENT_VIEW_ROLES);
  if (!guard.ok) redirect(guard.redirectTo);

  const cfg = getGatewayConfig();

  return (
    <AdminShell>
      <AdminPaymentReportsClient
        defaultEnv={cfg.environment}
        canExport={PAYMENT_ADMIN_ROLES.includes(guard.auth.role)}
      />
    </AdminShell>
  );
}
