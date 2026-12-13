import { NextResponse } from "next/server";
import { requireStrictPaymentApi, PAYMENT_VIEW_ROLES } from "@/lib/payments/admin-auth";
import { checkGatewayHealth, getGatewayConfig } from "@/lib/payments/upi-gateway";
import { createServiceRoleClient } from "@/lib/supabase/admin";

export async function POST() {
  const guard = await requireStrictPaymentApi(PAYMENT_VIEW_ROLES);
  if (!guard.ok) return guard.response;

  const cfg = getGatewayConfig();
  const health = await checkGatewayHealth();

  const supabaseAdmin = createServiceRoleClient();
  if (supabaseAdmin) {
    await supabaseAdmin.from("payment_gateway_health_logs").insert({
      environment: cfg.environment,
      health_status: health.healthStatus,
      latency_ms: health.latencyMs,
      error_summary: health.errorSummary,
    });
  }

  return NextResponse.json({
    environment: cfg.environment,
    liveEnabled: cfg.liveEnabled,
    healthStatus: health.healthStatus,
    latencyMs: health.latencyMs,
    errorSummary: health.errorSummary,
    checkedAt: new Date().toISOString(),
  });
}
