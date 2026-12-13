import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminPaymentSettingsClient } from "@/components/AdminPaymentSettingsClient";
import {
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";
import { getGatewayConfig } from "@/lib/payments/upi-gateway";
import { getSchoolSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsSettingsPage() {
  const guard = await requireStrictPaymentPage(PAYMENT_VIEW_ROLES);
  if (!guard.ok) redirect(guard.redirectTo);

  const [settings, cfg] = await Promise.all([
    getSchoolSettings(),
    Promise.resolve(getGatewayConfig()),
  ]);

  return (
    <AdminShell>
      <AdminPaymentSettingsClient
        initialFeePaise={settings.admission_fee_paise ?? 10000}
        canEdit={guard.auth.role === "SUPER_ADMIN"}
        configSummary={{
          env: cfg.environment,
          liveEnabled: cfg.liveEnabled,
          requireManualReview: cfg.manualReviewRequired,
          hasBaseUrl: Boolean(cfg.baseUrl),
          hasApiKey: Boolean(cfg.apiKey && cfg.apiSecret),
          hasWebhookSecret: Boolean(
            process.env.UPI_GATEWAY_WEBHOOK_SECRET_SANDBOX ||
              process.env.UPI_GATEWAY_WEBHOOK_SECRET_LIVE
          ),
        }}
      />
    </AdminShell>
  );
}
