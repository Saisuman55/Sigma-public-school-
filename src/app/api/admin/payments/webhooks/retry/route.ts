import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireStrictPaymentApi, PAYMENT_ADMIN_ROLES } from "@/lib/payments/admin-auth";
import {
  canTransitionPaymentStatus,
  recordPaymentAudit,
  resolveAuthoritativePaymentState,
} from "@/lib/payments/payment-service";
import { activateFormEntitlementAndQueueEmail } from "@/lib/payments/entitlement-service";
import { getGatewayConfig, getGatewayOrderStatus } from "@/lib/payments/upi-gateway";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import type { PaymentStatus } from "@/lib/types";

const retrySchema = z.object({ eventId: z.string().uuid() }).strict();

export async function POST(request: NextRequest) {
  const guard = await requireStrictPaymentApi(PAYMENT_ADMIN_ROLES);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = retrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid eventId." }, { status: 400 });
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: ev } = await supabaseAdmin
    .from("admission_payment_events")
    .select("*")
    .eq("id", parsed.data.eventId)
    .maybeSingle();

  if (!ev) {
    return NextResponse.json({ error: "Webhook event not found." }, { status: 404 });
  }

  if (ev.verification_result !== "VALID" || !ev.payment_order_id) {
    return NextResponse.json(
      { error: "Only signature-verified events linked to an order can be reprocessed." },
      { status: 400 }
    );
  }

  const lookup = await getGatewayOrderStatus(ev.gateway_order_id);
  if (!lookup.ok) {
    return NextResponse.json({ error: lookup.error }, { status: lookup.status });
  }

  const { data: order } = await supabaseAdmin
    .from("admission_payment_orders")
    .select("*")
    .eq("id", ev.payment_order_id)
    .single();

  const cfg = getGatewayConfig();
  const resolved = resolveAuthoritativePaymentState({
    gatewayStatus: lookup.data.status,
    verifiedBy: lookup.data.verified_by,
    manualReviewRequired: cfg.manualReviewRequired,
  });

  const oldStatus = order.payment_status as PaymentStatus;
  const nextStatus = canTransitionPaymentStatus(oldStatus, resolved.status)
    ? resolved.status
    : oldStatus;
  const nowIso = new Date().toISOString();

  await supabaseAdmin
    .from("admission_payment_orders")
    .update({
      payment_status: nextStatus,
      last_gateway_status: lookup.data.status,
      last_gateway_sync_at: nowIso,
    })
    .eq("id", order.id);

  if (nextStatus === "paid" && order) {
    await activateFormEntitlementAndQueueEmail(supabaseAdmin, order, nowIso);
  }

  await supabaseAdmin
    .from("admission_payment_events")
    .update({
      processing_status: "PROCESSED",
      retry_count: (ev.retry_count ?? 0) + 1,
      processed_at: nowIso,
      error_category: "",
    })
    .eq("id", ev.id);

  await recordPaymentAudit(supabaseAdmin, {
    paymentOrderId: order.id,
    paymentReference: order.payment_reference,
    actorUserId: guard.auth.userId,
    actorRole: guard.auth.role,
    action: "WEBHOOK_EVENT_REPROCESSED",
    oldStatus,
    newStatus: nextStatus,
    reason: `Reprocessed event ${ev.event_id}`,
  });

  return NextResponse.json({ ok: true, status: nextStatus });
}
