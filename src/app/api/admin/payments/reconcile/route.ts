import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireStrictPaymentApi, PAYMENT_ADMIN_ROLES } from "@/lib/payments/admin-auth";
import { issueApplicationAccessToken } from "@/lib/payments/access-token";
import { activateFormEntitlementAndQueueEmail } from "@/lib/payments/entitlement-service";
import { recordPaymentAudit } from "@/lib/payments/payment-service";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import type { PaymentStatus } from "@/lib/types";

const reconcileSchema = z
  .object({
    paymentOrderId: z.string().uuid(),
    decision: z.enum(["VERIFY", "REJECT"]),
    reason: z.string().trim().min(5, "A mandatory verification/rejection reason is required.").max(500),
    bankConfirmedChecks: z
      .object({
        amountMatches: z.boolean(),
        recipientMatches: z.boolean(),
        utrMatches: z.boolean(),
        notDuplicate: z.boolean(),
        settledInBank: z.boolean(),
      })
      .optional(),
  })
  .strict();

export async function POST(request: NextRequest) {
  // Only SUPER_ADMIN or SCHOOL_ADMIN (not ADMISSION_OFFICER / Support Admin) can verify/reject
  const guard = await requireStrictPaymentApi(PAYMENT_ADMIN_ROLES);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = reconcileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid reconciliation request." },
      { status: 400 }
    );
  }

  const { paymentOrderId, decision, reason, bankConfirmedChecks } = parsed.data;
  if (
    decision === "VERIFY" &&
    (!bankConfirmedChecks ||
      !bankConfirmedChecks.amountMatches ||
      !bankConfirmedChecks.recipientMatches ||
      !bankConfirmedChecks.utrMatches ||
      !bankConfirmedChecks.notDuplicate ||
      !bankConfirmedChecks.settledInBank)
  ) {
    return NextResponse.json(
      { error: "All 5 bank-statement verification checks must be confirmed before marking paid." },
      { status: 400 }
    );
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: order, error: orderErr } = await supabaseAdmin
    .from("admission_payment_orders")
    .select("*")
    .eq("id", paymentOrderId)
    .maybeSingle();

  if (orderErr || !order) {
    return NextResponse.json({ error: "Payment order not found." }, { status: 404 });
  }

  const oldStatus = order.payment_status as PaymentStatus;
  if (oldStatus === "paid") {
    return NextResponse.json(
      { error: "This payment is already verified as paid." },
      { status: 409 }
    );
  }

  const nowIso = new Date().toISOString();
  const newStatus: PaymentStatus = decision === "VERIFY" ? "paid" : "failed";

  const { error: updateErr } = await supabaseAdmin
    .from("admission_payment_orders")
    .update({
      payment_status: newStatus,
      verification_type: decision === "VERIFY" ? "MANUAL_BANK_VERIFIED" : "REJECTED",
      paid_at: decision === "VERIFY" ? order.paid_at || nowIso : null,
      verified_at: decision === "VERIFY" ? nowIso : null,
    })
    .eq("id", order.id);

  if (updateErr) {
    return NextResponse.json(
      { error: "Failed to update payment record." },
      { status: 500 }
    );
  }

  if (decision === "VERIFY") {
    await issueApplicationAccessToken(supabaseAdmin, {
      paymentOrderId: order.id,
      academicSession: order.academic_session,
      applyingClass: order.applying_class,
    });
    await activateFormEntitlementAndQueueEmail(supabaseAdmin, order, nowIso);
  }

  await supabaseAdmin
    .from("payment_alerts")
    .update({
      status: "RESOLVED",
      acknowledged_by: guard.auth.userId,
      acknowledged_at: nowIso,
    })
    .eq("payment_order_id", order.id)
    .eq("status", "OPEN");

  await recordPaymentAudit(supabaseAdmin, {
    paymentOrderId: order.id,
    paymentReference: order.payment_reference,
    actorUserId: guard.auth.userId,
    actorRole: guard.auth.role,
    action: decision === "VERIFY" ? "MANUAL_PAYMENT_VERIFIED" : "MANUAL_PAYMENT_REJECTED",
    oldStatus,
    newStatus,
    reason,
    metadata: {
      utr_reference: order.utr_reference,
      environment: order.payment_environment,
    },
  });

  return NextResponse.json({ ok: true, status: newStatus });
}
