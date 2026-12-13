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

const checkSchema = z.object({ paymentOrderId: z.string().uuid() }).strict();

export async function POST(request: NextRequest) {
  const guard = await requireStrictPaymentApi(PAYMENT_ADMIN_ROLES);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = checkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid paymentOrderId." }, { status: 400 });
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: order } = await supabaseAdmin
    .from("admission_payment_orders")
    .select("*")
    .eq("id", parsed.data.paymentOrderId)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ error: "Payment order not found." }, { status: 404 });
  }

  const lookupTarget = order.gateway_order_id || order.gateway_client_order_id;
  const lookup = await getGatewayOrderStatus(lookupTarget);
  const nowIso = new Date().toISOString();

  if (!lookup.ok) {
    await recordPaymentAudit(supabaseAdmin, {
      paymentOrderId: order.id,
      paymentReference: order.payment_reference,
      actorUserId: guard.auth.userId,
      actorRole: guard.auth.role,
      action: "GATEWAY_STATUS_CHECK_FAILED",
      oldStatus: order.payment_status,
      newStatus: order.payment_status,
      reason: lookup.error,
    });
    return NextResponse.json({ error: lookup.error }, { status: lookup.status });
  }

  const expectedInr = Number((order.amount_paise / 100).toFixed(2));
  if (
    lookup.data.client_order_id !== order.gateway_client_order_id ||
    Math.abs(Number(lookup.data.amount) - expectedInr) > 0.01
  ) {
    return NextResponse.json(
      { error: "Gateway order details did not match internal record." },
      { status: 409 }
    );
  }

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

  await supabaseAdmin
    .from("admission_payment_orders")
    .update({
      payment_status: nextStatus,
      verification_type:
        nextStatus === "paid" ? resolved.verificationType : order.verification_type,
      utr_reference: lookup.data.utr || lookup.data.submitted_utr || order.utr_reference,
      last_gateway_status: lookup.data.status,
      last_gateway_sync_at: nowIso,
      paid_at: nextStatus === "paid" ? lookup.data.paid_at || nowIso : order.paid_at,
      verified_at: nextStatus === "paid" ? nowIso : order.verified_at,
    })
    .eq("id", order.id);

  if (nextStatus === "paid") {
    await activateFormEntitlementAndQueueEmail(supabaseAdmin, order, nowIso);
  }

  await recordPaymentAudit(supabaseAdmin, {
    paymentOrderId: order.id,
    paymentReference: order.payment_reference,
    actorUserId: guard.auth.userId,
    actorRole: guard.auth.role,
    action: "GATEWAY_STATUS_CHECKED",
    oldStatus,
    newStatus: nextStatus,
    reason: `Gateway reported ${lookup.data.status}`,
  });

  return NextResponse.json({
    ok: true,
    gatewayStatus: lookup.data.status,
    status: nextStatus,
  });
}
