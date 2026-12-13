import { createHash, randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { activateFormEntitlementAndQueueEmail } from "@/lib/payments/entitlement-service";
import {
  canTransitionPaymentStatus,
  createPaymentAlert,
  recordPaymentAudit,
} from "@/lib/payments/payment-service";
import {
  getYoupiConfig,
  verifyYoupiWebhookSignature,
} from "@/lib/payments/youpi-pg";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import type { PaymentStatus } from "@/lib/types";

interface YoupiWebhookPayload {
  event?: string;
  paymentId?: string;
  orderId?: string;
  amount?: string | number;
  amountPaise?: number;
  currency?: string;
  method?: string;
  utr?: string | null;
  settlementState?: string;
  verificationLevel?: number;
  completedAt?: string | null;
  metadata?: Record<string, unknown>;
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const payloadHash = createHash("sha256").update(rawBody, "utf8").digest("hex");
  const signatureHeader = request.headers.get("x-gateway-signature");

  const cfg = getYoupiConfig();
  const sigCheck = verifyYoupiWebhookSignature({
    rawBody,
    signatureHeader,
    secret: cfg.webhookSecret,
  });

  const supabaseAdmin = createServiceRoleClient();

  if (!sigCheck.ok) {
    if (supabaseAdmin) {
      await supabaseAdmin.from("admission_payment_events").insert({
        event_id: `youpi-invalid-${randomUUID()}`,
        event_type: "youpi_webhook",
        payment_environment: cfg.environment,
        payload_hash: payloadHash,
        verification_result:
          sigCheck.reason === "MALFORMED" ? "MALFORMED" : "INVALID_SIGNATURE",
        processing_status: "QUARANTINED",
        error_category: sigCheck.reason,
      });

      await createPaymentAlert(supabaseAdmin, {
        alertKey: `youpi-sig-fail-${payloadHash.slice(0, 16)}`,
        severity: "CRITICAL",
        title: "YouPI-PG webhook signature verification failed",
        description: `Rejected incoming YouPI-PG webhook (${sigCheck.reason}).`,
      });
    }

    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 401 }
    );
  }

  let payload: YoupiWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as YoupiWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Malformed JSON." }, { status: 400 });
  }

  const eventType = (payload.event || "").toUpperCase();
  const paymentId = payload.paymentId || "";
  const orderId = payload.orderId || "";

  if (!eventType || !paymentId || !orderId) {
    return NextResponse.json(
      { error: "Incomplete YouPI-PG webhook payload." },
      { status: 400 }
    );
  }

  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 }
    );
  }

  const eventId = `youpi:${eventType}:${paymentId}:${payload.utr || payloadHash.slice(0, 12)}`;

  // Idempotent event insert
  const { error: eventInsertError } = await supabaseAdmin
    .from("admission_payment_events")
    .insert({
      event_id: eventId,
      event_type: eventType,
      gateway_order_id: paymentId,
      payment_reference: orderId,
      payment_environment: cfg.environment,
      payload_hash: payloadHash,
      verification_result: "VALID",
      processing_status: "RECEIVED",
      sanitized_payload: {
        event: eventType,
        paymentId,
        orderId,
        amount: payload.amount ?? null,
        amountPaise: payload.amountPaise ?? null,
        currency: payload.currency ?? "INR",
        method: payload.method ?? "UPI",
        settlementState: payload.settlementState ?? null,
        verificationLevel: payload.verificationLevel ?? null,
      },
    });

  if (eventInsertError?.code === "23505") {
    return NextResponse.json({ ok: true, deduplicated: true });
  }

  const { data: order, error: orderError } = await supabaseAdmin
    .from("admission_payment_orders")
    .select("*")
    .eq("payment_reference", orderId)
    .maybeSingle();

  if (orderError || !order) {
    await supabaseAdmin
      .from("admission_payment_events")
      .update({
        processing_status: "QUARANTINED",
        error_category: "UNKNOWN_ORDER",
        processed_at: new Date().toISOString(),
      })
      .eq("event_id", eventId);

    return NextResponse.json({ ok: true, quarantined: "UNKNOWN_ORDER" });
  }

  // Verify amount & currency match
  const reportedPaise =
    typeof payload.amountPaise === "number"
      ? payload.amountPaise
      : payload.amount !== undefined
        ? Math.round(Number(payload.amount) * 100)
        : order.amount_paise;

  if (
    reportedPaise !== order.amount_paise ||
    (payload.currency && payload.currency !== order.currency)
  ) {
    await supabaseAdmin
      .from("admission_payment_events")
      .update({
        payment_order_id: order.id,
        processing_status: "QUARANTINED",
        error_category: "AMOUNT_OR_CURRENCY_MISMATCH",
        processed_at: new Date().toISOString(),
      })
      .eq("event_id", eventId);

    await createPaymentAlert(supabaseAdmin, {
      alertKey: `youpi-amt-${order.payment_reference}`,
      severity: "CRITICAL",
      title: "YouPI-PG payment amount mismatch",
      description: `Order ${order.payment_reference} expected ${order.amount_paise} paise, got ${reportedPaise}.`,
      paymentOrderId: order.id,
      paymentReference: order.payment_reference,
    });

    return NextResponse.json({ ok: true, quarantined: "AMOUNT_MISMATCH" });
  }

  const currentStatus = order.payment_status as PaymentStatus;
  let nextStatus: PaymentStatus = currentStatus;
  let verificationType = order.verification_type as
    | "PENDING"
    | "AUTOMATIC_PG"
    | "MANUAL_BANK_VERIFIED"
    | "REJECTED";

  const isReconciled =
    eventType === "RECONCILED" ||
    payload.settlementState === "RECONCILED" ||
    (eventType === "SUCCESS" &&
      (!cfg.manualReviewRequired || (payload.verificationLevel ?? 0) >= 2));

  if (isReconciled) {
    nextStatus = "paid";
    verificationType = "AUTOMATIC_PG";
  } else if (
    eventType === "OBSERVED_SUCCESS" ||
    eventType === "MANUAL_REVIEW" ||
    eventType === "SUCCESS"
  ) {
    nextStatus = "under_review";
    verificationType = "PENDING";
  } else if (eventType === "EXPIRED") {
    nextStatus = "expired";
  } else if (eventType === "FAILED" || eventType === "CANCELLED") {
    nextStatus = "failed";
    verificationType = "REJECTED";
  }

  if (!canTransitionPaymentStatus(currentStatus, nextStatus)) {
    await supabaseAdmin
      .from("admission_payment_events")
      .update({
        payment_order_id: order.id,
        processing_status: "IGNORED_STALE",
        processed_at: new Date().toISOString(),
      })
      .eq("event_id", eventId);

    return NextResponse.json({ ok: true, ignored: "STALE_OR_TERMINAL" });
  }

  const nowIso = new Date().toISOString();
  const utr = payload.utr || order.utr_reference || "";

  await supabaseAdmin
    .from("admission_payment_orders")
    .update({
      gateway_order_id: paymentId,
      payment_status: nextStatus,
      verification_type: verificationType,
      payment_method: payload.method || order.payment_method || "UPI",
      utr_reference: utr,
      paid_at:
        nextStatus === "paid"
          ? order.paid_at || payload.completedAt || nowIso
          : order.paid_at,
      verified_at: nextStatus === "paid" ? order.verified_at || nowIso : order.verified_at,
      gateway_last_checked_at: nowIso,
    })
    .eq("id", order.id);

  if (nextStatus === "paid") {
    await activateFormEntitlementAndQueueEmail(
      supabaseAdmin,
      order,
      payload.completedAt || nowIso
    );
  }

  await recordPaymentAudit(supabaseAdmin, {
    paymentOrderId: order.id,
    paymentReference: order.payment_reference,
    actorRole: "WEBHOOK",
    action: `YOUPI_WEBHOOK_${eventType}`,
    oldStatus: currentStatus,
    newStatus: nextStatus,
    reason: `YouPI-PG event ${eventType}`,
    metadata: {
      paymentId,
      utr: utr || null,
      settlementState: payload.settlementState ?? null,
      verificationLevel: payload.verificationLevel ?? null,
    },
  });

  await supabaseAdmin
    .from("admission_payment_events")
    .update({
      payment_order_id: order.id,
      processing_status: "PROCESSED",
      processed_at: nowIso,
    })
    .eq("event_id", eventId);

  return NextResponse.json({
    ok: true,
    paymentReference: order.payment_reference,
    status: nextStatus,
  });
}
