import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireStrictPaymentApi, PAYMENT_ADMIN_ROLES } from "@/lib/payments/admin-auth";
import { recordPaymentAudit } from "@/lib/payments/payment-service";
import { createServiceRoleClient } from "@/lib/supabase/admin";

const alertSchema = z
  .object({
    alertId: z.string().uuid(),
    status: z.enum(["ACKNOWLEDGED", "RESOLVED"]),
  })
  .strict();

export async function POST(request: NextRequest) {
  const guard = await requireStrictPaymentApi(PAYMENT_ADMIN_ROLES);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = alertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid alert update." }, { status: 400 });
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: alert } = await supabaseAdmin
    .from("payment_alerts")
    .update({
      status: parsed.data.status,
      acknowledged_by: guard.auth.userId,
      acknowledged_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.alertId)
    .select("id, payment_order_id, payment_reference, title")
    .maybeSingle();

  if (!alert) {
    return NextResponse.json({ error: "Alert not found." }, { status: 404 });
  }

  await recordPaymentAudit(supabaseAdmin, {
    paymentOrderId: alert.payment_order_id,
    paymentReference: alert.payment_reference,
    actorUserId: guard.auth.userId,
    actorRole: guard.auth.role,
    action: "PAYMENT_ALERT_UPDATED",
    newStatus: parsed.data.status,
    reason: alert.title,
  });

  return NextResponse.json({ ok: true });
}
