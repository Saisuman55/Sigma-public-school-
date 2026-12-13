import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminPaymentTransactionsClient } from "@/components/AdminPaymentTransactionsClient";
import {
  PAYMENT_ADMIN_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";
import { fetchAdminPaymentOrders } from "@/lib/payments/admin-payments";
import { getGatewayConfig } from "@/lib/payments/upi-gateway";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsReconciliationPage() {
  const guard = await requireStrictPaymentPage(PAYMENT_ADMIN_ROLES);
  if (!guard.ok) redirect(guard.redirectTo);

  const orders = await fetchAdminPaymentOrders(guard.auth.supabase, 500);
  const cfg = getGatewayConfig();

  return (
    <AdminShell>
      <AdminPaymentTransactionsClient
        orders={orders}
        mode="reconciliation"
        title="Manual Bank Reconciliation"
        subtitle="Verify pending or UTR-submitted payments against actual school bank statements."
        defaultEnv={cfg.environment}
        canReconcile={true}
      />
    </AdminShell>
  );
}
