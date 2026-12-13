import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminPaymentGatewayClient } from "@/components/AdminPaymentGatewayClient";
import {
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";
import { fetchAdminGatewayHealthLogs } from "@/lib/payments/admin-payments";
import { getGatewayConfig } from "@/lib/payments/upi-gateway";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsGatewayPage() {
  const guard = await requireStrictPaymentPage(PAYMENT_VIEW_ROLES);
  if (!guard.ok) redirect(guard.redirectTo);

  const logs = await fetchAdminGatewayHealthLogs(guard.auth.supabase, 50);
  const cfg = getGatewayConfig();

  return (
    <AdminShell>
      <AdminPaymentGatewayClient
        logs={logs}
        currentConfig={{
          env: cfg.environment,
          liveEnabled: cfg.liveEnabled,
          hasBaseUrl: Boolean(cfg.baseUrl),
          hasApiKey: Boolean(cfg.apiKey && cfg.apiSecret),
          hasWebhookSecret: Boolean(
            process.env.UPI_GATEWAY_WEBHOOK_SECRET_SANDBOX ||
              process.env.UPI_GATEWAY_WEBHOOK_SECRET_LIVE
          ),
          requireManualReview: cfg.manualReviewRequired,
        }}
      />
    </AdminShell>
  );
}
