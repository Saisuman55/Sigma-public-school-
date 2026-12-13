import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { AdminPaymentSettingsClient } from "@/components/AdminPaymentSettingsClient";
import {
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentPage,
} from "@/lib/payments/admin-auth";
import {
  checkGatewayHealth,
  getGatewayConfig,
  resolveActivePaymentRuntime,
} from "@/lib/payments/upi-gateway";
import { getSchoolSettings } from "@/lib/data";
import { createServiceRoleClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsSettingsPage() {
  const guard = await requireStrictPaymentPage(PAYMENT_VIEW_ROLES);
  if (!guard.ok) redirect(guard.redirectTo);

  const runtime = resolveActivePaymentRuntime();
  const cfg = getGatewayConfig();
  const supabaseAdmin = createServiceRoleClient();

  const [settings, health, lastWebhookRes] = await Promise.all([
    getSchoolSettings(),
    checkGatewayHealth(),
    supabaseAdmin
      ? supabaseAdmin
          .from("admission_payment_events")
          .select("created_at")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return (
    <AdminShell>
      <AdminPaymentSettingsClient
        initialFeePaise={settings.admission_fee_paise ?? 10000}
        canEdit={guard.auth.role === "SUPER_ADMIN"}
        configSummary={{
          provider: runtime.provider,
          env: runtime.environment,
          liveEnabled: runtime.liveEnabled,
          requireManualReview: runtime.manualReviewRequired,
          ready: runtime.ready,
          readyError: runtime.error || null,
          directUpiConfigured: runtime.directUpiConfigured,
          youpiConfigured: runtime.youpiConfigured,
          youpiWebhookConfigured: runtime.youpiWebhookConfigured,
          hasBaseUrl: runtime.upiGatewayConfigured,
          hasApiKey: Boolean(cfg.apiKey && cfg.apiSecret),
          hasWebhookSecret: Boolean(
            runtime.youpiWebhookConfigured ||
              process.env.UPI_GATEWAY_WEBHOOK_SECRET_SANDBOX ||
              process.env.UPI_GATEWAY_WEBHOOK_SECRET_LIVE
          ),
          healthStatus: health.healthStatus,
          healthSummary: health.errorSummary || null,
          lastWebhookAt: lastWebhookRes.data?.created_at ?? null,
        }}
      />
    </AdminShell>
  );
}
