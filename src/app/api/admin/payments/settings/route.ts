import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireStrictPaymentApi } from "@/lib/payments/admin-auth";
import { recordPaymentAudit } from "@/lib/payments/payment-service";
import { createServiceRoleClient } from "@/lib/supabase/admin";

const settingsSchema = z
  .object({
    admission_fee_paise: z.number().int().min(0).max(10000000),
    confirmed: z.literal(true),
  })
  .strict();

export async function POST(request: NextRequest) {
  // Strictly SUPER_ADMIN only
  const guard = await requireStrictPaymentApi(["SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid fee configuration or missing confirmation." },
      { status: 400 }
    );
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: current } = await supabaseAdmin
    .from("school_settings")
    .select("admission_fee_paise")
    .eq("id", 1)
    .maybeSingle();

  const oldFee = current?.admission_fee_paise ?? 10000;
  const newFee = parsed.data.admission_fee_paise;

  const { error } = await supabaseAdmin
    .from("school_settings")
    .update({ admission_fee_paise: newFee })
    .eq("id", 1);

  if (error) {
    return NextResponse.json(
      { error: "Failed to update admission fee setting." },
      { status: 500 }
    );
  }

  await recordPaymentAudit(supabaseAdmin, {
    actorUserId: guard.auth.userId,
    actorRole: guard.auth.role,
    action: "PAYMENT_SETTINGS_UPDATED",
    oldStatus: String(oldFee),
    newStatus: String(newFee),
    reason: `Changed admission_fee_paise from ${oldFee} to ${newFee}`,
  });

  return NextResponse.json({ ok: true, admission_fee_paise: newFee });
}
