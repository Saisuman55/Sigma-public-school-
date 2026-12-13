import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  PAYMENT_ADMIN_ROLES,
  requireStrictPaymentApi,
} from "@/lib/payments/admin-auth";
import { recordPaymentAudit } from "@/lib/payments/payment-service";
import { createServiceRoleClient } from "@/lib/supabase/admin";

const refundSchema = z
  .object({
    paymentOrderId: z.string().uuid(),
    duplicateDebitFlagged: z.boolean().optional(),
    duplicateOfOrderId: z.string().uuid().nullable().optional(),
    investigationNotes: z.string().trim().max(500).optional(),
    refundStatus: z
      .enum(["none", "requested", "approved", "processed", "rejected"])
      .optional(),
    refundReference: z.string().trim().max(100).optional(),
    refundAmountPaise: z.number().int().min(0).max(10000000).optional(),
    refundNotes: z.string().trim().min(5, "Audit note (min 5 chars) is required.").max(500),
  })
  .strict();

export async function POST(request: NextRequest) {
  const guard = await requireStrictPaymentApi(PAYMENT_ADMIN_ROLES);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = refundSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid refund/investigation payload." },
      { status: 400 }
    );
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: order } = await supabaseAdmin
    .from("admission_payment_orders")
    .select("id, payment_reference, refund_status, duplicate_debit_flagged")
    .eq("id", parsed.data.paymentOrderId)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ error: "Payment order not found." }, { status: 404 });
  }

  const updates: Record<string, unknown> = {
    refund_recorded_by: guard.auth.userId,
    refund_recorded_at: new Date().toISOString(),
    refund_notes: parsed.data.refundNotes,
  };

  if (parsed.data.duplicateDebitFlagged !== undefined) {
    updates.duplicate_debit_flagged = parsed.data.duplicateDebitFlagged;
  }
  if (parsed.data.duplicateOfOrderId !== undefined) {
    updates.duplicate_of_order_id = parsed.data.duplicateOfOrderId;
  }
  if (parsed.data.investigationNotes !== undefined) {
    updates.investigation_notes = parsed.data.investigationNotes;
  }
  if (parsed.data.refundStatus !== undefined) {
    updates.refund_status = parsed.data.refundStatus;
  }
  if (parsed.data.refundReference !== undefined) {
    updates.refund_reference = parsed.data.refundReference;
  }
  if (parsed.data.refundAmountPaise !== undefined) {
    updates.refund_amount_paise = parsed.data.refundAmountPaise;
  }

  const { error } = await supabaseAdmin
    .from("admission_payment_orders")
    .update(updates)
    .eq("id", order.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to record refund / investigation update." },
      { status: 500 }
    );
  }

  await recordPaymentAudit(supabaseAdmin, {
    paymentOrderId: order.id,
    paymentReference: order.payment_reference,
    actorUserId: guard.auth.userId,
    actorRole: guard.auth.role,
    action: "REFUND_OR_DUPLICATE_DEBIT_RECORDED",
    oldStatus: String(order.refund_status || "none"),
    newStatus: String(parsed.data.refundStatus || order.refund_status || "none"),
    reason: parsed.data.refundNotes,
    metadata: {
      duplicate_debit_flagged: parsed.data.duplicateDebitFlagged,
      refund_reference: parsed.data.refundReference,
      refund_amount_paise: parsed.data.refundAmountPaise,
    },
  });

  return NextResponse.json({ ok: true });
}
