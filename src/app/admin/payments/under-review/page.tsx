import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminPaymentTransactionsClient } from "@/components/AdminPaymentTransactionsClient";
import {
  PAYMENT_ADMIN_ROLES,
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";
import { fetchAdminPaymentOrders } from "@/lib/payments/admin-payments";
import { getGatewayConfig } from "@/lib/payments/upi-gateway";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsUnderReviewPage() {
  const guard = await requireStrictPaymentPage(PAYMENT_VIEW_ROLES);
  if (!guard.ok) redirect(guard.redirectTo);

  const orders = await fetchAdminPaymentOrders(guard.auth.supabase, 500);
  const cfg = getGatewayConfig();

  return (
    <AdminShell>
      <AdminPaymentTransactionsClient
        orders={orders}
        mode="under_review"
        title="Payments Under Review"
        subtitle="UTR claims and manual verification queue awaiting bank statement confirmation."
        defaultEnv={cfg.environment}
        canReconcile={PAYMENT_ADMIN_ROLES.includes(guard.auth.role)}
      />
    </AdminShell>
  );
}
