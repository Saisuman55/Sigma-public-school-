import { NextResponse, type NextRequest } from "next/server";
import { issueApplicationAccessToken } from "@/lib/payments/access-token";
import { createServiceRoleClient } from "@/lib/supabase/admin";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ reference: string }> }
) {
  const { reference } = await context.params;
  if (!/^SPS-ADM-PAY-[A-F0-9]{12}$/.test(reference)) {
    return NextResponse.json(
      { error: "Invalid payment reference format." },
      { status: 400 }
    );
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Payment service unavailable." },
      { status: 503 }
    );
  }

  const { data: order, error } = await supabaseAdmin
    .from("admission_payment_orders")
    .select(
      "id, payment_reference, academic_session, applying_class, amount_paise, currency, payment_environment, payment_status, verification_type, expires_at, paid_at, verified_at, admission_application_id"
    )
    .eq("payment_reference", reference)
    .maybeSingle();

  if (error || !order) {
    return NextResponse.json(
      { error: "Payment record not found." },
      { status: 404 }
    );
  }

  let accessToken: string | null = null;
  let tokenExpiresAt: string | null = null;

  // Issue one-time application access token ONLY if server-verified paid & not yet applied
  if (order.payment_status === "paid" && !order.admission_application_id) {
    const issued = await issueApplicationAccessToken(supabaseAdmin, {
      paymentOrderId: order.id,
      academicSession: order.academic_session,
      applyingClass: order.applying_class,
    });
    if (issued) {
      accessToken = issued.rawToken;
      tokenExpiresAt = issued.expiresAt;
    }
  }

  return NextResponse.json({
    paymentReference: order.payment_reference,
    academicSession: order.academic_session,
    applyingClass: order.applying_class,
    amountPaise: order.amount_paise,
    currency: order.currency,
    environment: order.payment_environment,
    status: order.payment_status,
    verificationType: order.verification_type,
    expiresAt: order.expires_at,
    paidAt: order.paid_at,
    verifiedAt: order.verified_at,
    applicationSubmitted: Boolean(order.admission_application_id),
    accessToken,
    tokenExpiresAt,
  });
}
