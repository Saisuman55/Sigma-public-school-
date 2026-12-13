import { createHash, randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  canTransitionPaymentStatus,
  createPaymentAlert,
  recordPaymentAudit,
  resolveAuthoritativePaymentState,
} from "@/lib/payments/payment-service";
import { activateFormEntitlementAndQueueEmail } from "@/lib/payments/entitlement-service";
import {
  getGatewayConfig,
  getGatewayOrderStatus,
} from "@/lib/payments/upi-gateway";
import {
  getWebhookSecretForEnvironment,
  verifyUpiWebhookSignature,
} from "@/lib/payments/verify-upi-webhook";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import type { PaymentEnvironment, PaymentStatus } from "@/lib/types";

interface WebhookPayload {
  event_id?: string;
  event_sequence?: number;
  event?: string;
  data?: {
    order_id?: string;
    client_order_id?: string;
    amount?: number;
    currency?: string;
    status?: string;
    verified_by?: string | null;
    environment?: PaymentEnvironment;
    utr?: string | null;
    submitted_utr?: string | null;
    paid_at?: string | null;
  };
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const payloadHash = createHash("sha256").update(rawBody, "utf8").digest("hex");
  const signatureHeader = request.headers.get("x-signature");
  const headerEventId = request.headers.get("x-event-id") || "";
  const headerEventType = request.headers.get("x-event") || "";

  const cfg = getGatewayConfig();
  const secret = getWebhookSecretForEnvironment(cfg.environment);
  const sigCheck = verifyUpiWebhookSignature({
    rawBody,
    signatureHeader,
    secret,
  });

  const supabaseAdmin = createServiceRoleClient();

  if (!sigCheck.ok) {
    if (supabaseAdmin) {
      const eventId = headerEventId || `invalid-${randomUUID()}`;
      await supabaseAdmin.from("admission_payment_events").insert({
        event_id: eventId,
        event_type: headerEventType || "unknown",
        payment_environment: cfg.environment,
        payload_hash: payloadHash,
        verification_result:
          sigCheck.reason === "EXPIRED_TIMESTAMP"
            ? "EXPIRED_TIMESTAMP"
            : sigCheck.reason === "MALFORMED"
              ? "MALFORMED"
              : "INVALID_SIGNATURE",
        processing_status: "QUARANTINED",
        error_category: sigCheck.reason,
      });

      await createPaymentAlert(supabaseAdmin, {
        alertKey: `sig-fail-${payloadHash.slice(0, 16)}`,
        severity: "CRITICAL",
        title: "Webhook signature verification failed",
        description: `Rejected incoming UPI webhook (${sigCheck.reason}).`,
      });
    }

    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 401 }
    );
  }

  let payload: WebhookPayload;
  try {
    payload = JSON.parse(rawBody) as WebhookPayload;
  } catch {
    return NextResponse.json({ error: "Malformed JSON." }, { status: 400 });
  }

  const eventId = payload.event_id || headerEventId;
  const eventType = payload.event || headerEventType;
  const eventSequence = Number(payload.event_sequence ?? 0) || 0;
  const orderData = payload.data;

  if (!eventId || !eventType || !orderData?.order_id || !orderData?.client_order_id) {
    return NextResponse.json(
      { error: "Missing required webhook fields." },
      { status: 400 }
    );
  }

  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 }
    );
  }

  // Idempotent event_id check
  const { data: existingEvent } = await supabaseAdmin
    .from("admission_payment_events")
    .select("id, processing_status")
    .eq("event_id", eventId)
    .maybeSingle();

  if (existingEvent) {
    return NextResponse.json({ ok: true, duplicate: true }, { status: 200 });
  }

  const { data: order } = await supabaseAdmin
    .from("admission_payment_orders")
    .select("*")
    .eq("gateway_client_order_id", orderData.client_order_id)
    .maybeSingle();

  if (!order || order.gateway_order_id !== orderData.order_id) {
    await supabaseAdmin.from("admission_payment_events").insert({
      event_id: eventId,
      event_sequence: eventSequence,
      gateway_order_id: orderData.order_id,
      event_type: eventType,
      payment_environment: cfg.environment,
      payload_hash: payloadHash,
      verification_result: "VALID",
      processing_status: "QUARANTINED",
      error_category: "UNKNOWN_OR_MISMATCHED_ORDER",
    });

    await createPaymentAlert(supabaseAdmin, {
      alertKey: `unknown-order-${eventId}`,
      severity: "CRITICAL",
      title: "Webhook for unknown or mismatched order",
      description: `Gateway order ${orderData.order_id} did not match internal order ${orderData.client_order_id}.`,
    });

    return NextResponse.json({ error: "Unknown order." }, { status: 404 });
  }

  // Validate environment, currency, and exact amount
  const expectedAmountInr = Number((order.amount_paise / 100).toFixed(2));
  const payloadAmountInr = Number(orderData.amount ?? 0);
  if (
    orderData.environment !== order.payment_environment ||
    (orderData.currency && orderData.currency !== "INR") ||
    Math.abs(payloadAmountInr - expectedAmountInr) > 0.01
  ) {
    await supabaseAdmin.from("admission_payment_events").insert({
      event_id: eventId,
      event_sequence: eventSequence,
      payment_order_id: order.id,
      gateway_order_id: orderData.order_id,
      event_type: eventType,
      payment_environment: order.payment_environment,
      payload_hash: payloadHash,
      verification_result: "VALID",
      processing_status: "QUARANTINED",
      error_category: "AMOUNT_OR_ENV_MISMATCH",
    });

    await createPaymentAlert(supabaseAdmin, {
      alertKey: `mismatch-${order.id}-${eventId}`,
      severity: "CRITICAL",
      title: "Payment amount or environment mismatch",
      description: `Expected ₹${expectedAmountInr} (${order.payment_environment}), received ₹${payloadAmountInr} (${orderData.environment}).`,
      paymentOrderId: order.id,
      paymentReference: order.payment_reference,
    });

    return NextResponse.json(
      { error: "Amount or environment mismatch." },
      { status: 400 }
    );
  }

  // Sequence protection: prevent out-of-order stale events
  if (eventSequence > 0 && eventSequence <= (order.last_event_sequence ?? 0)) {
    await supabaseAdmin.from("admission_payment_events").insert({
      event_id: eventId,
      event_sequence: eventSequence,
      payment_order_id: order.id,
      gateway_order_id: orderData.order_id,
      event_type: eventType,
      payment_environment: order.payment_environment,
      payload_hash: payloadHash,
      verification_result: "VALID",
      processing_status: "DUPLICATE",
      error_category: "STALE_SEQUENCE",
    });
    return NextResponse.json({ ok: true, stale: true }, { status: 200 });
  }

  // Server-to-server cross-check before unlocking or updating paid/review states
  let authoritativeStatus = orderData.status || eventType.replace("order.", "");
  let authoritativeVerifiedBy = orderData.verified_by ?? null;
  let authoritativeUtr = orderData.utr || orderData.submitted_utr || null;

  if (cfg.mode !== "mock" && (eventType === "order.paid" || eventType === "order.under_review")) {
    const lookup = await getGatewayOrderStatus(orderData.order_id);
    if (!lookup.ok) {
      await supabaseAdmin.from("admission_payment_events").insert({
        event_id: eventId,
        event_sequence: eventSequence,
        payment_order_id: order.id,
        gateway_order_id: orderData.order_id,
        event_type: eventType,
        payment_environment: order.payment_environment,
        payload_hash: payloadHash,
        verification_result: "VALID",
        processing_status: "FAILED",
        error_category: "GATEWAY_CROSSCHECK_FAILED",
      });
      return NextResponse.json(
        { error: "Failed to verify order with gateway." },
        { status: 502 }
      );
    }

    if (
      lookup.data.client_order_id !== order.gateway_client_order_id ||
      Math.abs(Number(lookup.data.amount) - expectedAmountInr) > 0.01 ||
      lookup.data.environment !== order.payment_environment
    ) {
      return NextResponse.json(
        { error: "Gateway cross-check mismatch." },
        { status: 400 }
      );
    }

    authoritativeStatus = lookup.data.status;
    authoritativeVerifiedBy = lookup.data.verified_by;
    authoritativeUtr = lookup.data.utr || lookup.data.submitted_utr || authoritativeUtr;
  }

  const resolved = resolveAuthoritativePaymentState({
    gatewayStatus: authoritativeStatus,
    verifiedBy: authoritativeVerifiedBy,
    manualReviewRequired: cfg.manualReviewRequired,
  });

  const currentStatus = order.payment_status as PaymentStatus;
  const nowIso = new Date().toISOString();

  if (canTransitionPaymentStatus(currentStatus, resolved.status)) {
    await supabaseAdmin
      .from("admission_payment_orders")
      .update({
        payment_status: resolved.status,
        verification_type: resolved.verificationType,
        utr_reference: authoritativeUtr || order.utr_reference,
        last_event_sequence: Math.max(eventSequence, order.last_event_sequence ?? 0),
        last_gateway_status: authoritativeStatus,
        last_webhook_at: nowIso,
        last_gateway_sync_at: nowIso,
        paid_at: resolved.status === "paid" ? orderData.paid_at || nowIso : order.paid_at,
        verified_at: resolved.status === "paid" ? nowIso : order.verified_at,
      })
      .eq("id", order.id);

    await recordPaymentAudit(supabaseAdmin, {
      paymentOrderId: order.id,
      paymentReference: order.payment_reference,
      action: "WEBHOOK_STATE_UPDATED",
      oldStatus: currentStatus,
      newStatus: resolved.status,
      reason: `Event ${eventType} (${eventId})`,
      metadata: {
        gateway_status: authoritativeStatus,
        verification_type: resolved.verificationType,
      },
    });
  }

  if (resolved.status === "paid") {
    await activateFormEntitlementAndQueueEmail(supabaseAdmin, order, nowIso);
  }

  if (resolved.status === "manual_verification_required") {
    await createPaymentAlert(supabaseAdmin, {
      alertKey: `manual-review-${order.id}`,
      severity: "WARNING",
      title: "Payment requires manual bank verification",
      description: `Order ${order.payment_reference} has UTR claim ${authoritativeUtr || "(pending)"} awaiting bank reconciliation.`,
      paymentOrderId: order.id,
      paymentReference: order.payment_reference,
    });
  }

  await supabaseAdmin.from("admission_payment_events").insert({
    event_id: eventId,
    event_sequence: eventSequence,
    payment_order_id: order.id,
    gateway_order_id: orderData.order_id,
    event_type: eventType,
    payment_environment: order.payment_environment,
    payload_hash: payloadHash,
    verification_result: "VALID",
    processing_status: "PROCESSED",
    safe_summary: {
      gateway_status: authoritativeStatus,
      resolved_status: resolved.status,
    },
    processed_at: nowIso,
  });

  return NextResponse.json({ ok: true, status: resolved.status }, { status: 200 });
}
