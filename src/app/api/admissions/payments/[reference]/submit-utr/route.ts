import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  createPaymentAlert,
  recordPaymentAudit,
} from "@/lib/payments/payment-service";
import { checkEnquiryRateLimit } from "@/lib/rate-limit";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import {
  isTrustedSameOriginRequest,
  readBoundedJsonBody,
} from "@/lib/validation/enquiry";

const utrSchema = z
  .object({
    utr_reference: z
      .string()
      .trim()
      .regex(
        /^[A-Za-z0-9]{8,24}$/,
        "Enter a valid 8–24 character UPI UTR / Transaction Reference."
      ),
  })
  .strict();

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ reference: string }> }
) {
  if (!isTrustedSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin UTR submission is not permitted." },
      { status: 403 }
    );
  }

  const { reference } = await context.params;
  if (!/^SPS-ADM-PAY-[A-F0-9]{12}$/.test(reference)) {
    return NextResponse.json(
      { error: "Invalid payment reference format." },
      { status: 400 }
    );
  }

  const rateCheck = await checkEnquiryRateLimit(request);
  if (rateCheck.unavailable) {
    return NextResponse.json(
      { error: "Rate limiter unavailable. Please try again shortly." },
      { status: 503 }
    );
  }
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const bodyResult = await readBoundedJsonBody(request, 2048);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const parsed = utrSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid UTR reference." },
      { status: 400 }
    );
  }

  const utr = parsed.data.utr_reference.toUpperCase();
  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Payment service unavailable." },
      { status: 503 }
    );
  }

  const { data: order } = await supabaseAdmin
    .from("admission_payment_orders")
    .select("id, payment_reference, payment_status, utr_reference")
    .eq("payment_reference", reference)
    .maybeSingle();

  if (!order) {
    return NextResponse.json(
      { error: "Payment order not found." },
      { status: 404 }
    );
  }

  if (order.payment_status === "paid") {
    return NextResponse.json(
      { error: "This payment is already verified as paid." },
      { status: 409 }
    );
  }

  if (
    order.payment_status !== "created" &&
    order.payment_status !== "pending" &&
    order.payment_status !== "manual_verification_required"
  ) {
    return NextResponse.json(
      { error: "Cannot submit UTR for this payment status." },
      { status: 409 }
    );
  }

  // Prevent duplicate UTR reuse across different orders
  const { data: existingUtr } = await supabaseAdmin
    .from("admission_payment_orders")
    .select("id")
    .eq("utr_reference", utr)
    .neq("id", order.id)
    .limit(1);

  if (existingUtr && existingUtr.length > 0) {
    return NextResponse.json(
      { error: "This UTR reference has already been submitted for another order." },
      { status: 409 }
    );
  }

  const nowIso = new Date().toISOString();
  const { error: updateErr } = await supabaseAdmin
    .from("admission_payment_orders")
    .update({
      utr_reference: utr,
      payment_status: "manual_verification_required",
      verification_type: "PENDING",
      last_gateway_status: "utr_submitted_by_parent",
      last_gateway_sync_at: nowIso,
    })
    .eq("id", order.id);

  if (updateErr) {
    return NextResponse.json(
      { error: "Unable to save UTR reference. Please try again." },
      { status: 500 }
    );
  }

  await createPaymentAlert(supabaseAdmin, {
    alertKey: `direct-utr-${order.id}`,
    severity: "WARNING",
    title: "Direct UPI UTR claim awaiting bank verification",
    description: `Order ${order.payment_reference} submitted UTR ${utr} for ₹100 Admission Form Fee. Verify in bank statement before unlocking form.`,
    paymentOrderId: order.id,
    paymentReference: order.payment_reference,
  });

  await recordPaymentAudit(supabaseAdmin, {
    paymentOrderId: order.id,
    paymentReference: order.payment_reference,
    action: "UTR_CLAIM_SUBMITTED",
    oldStatus: order.payment_status,
    newStatus: "manual_verification_required",
    reason: `Parent submitted UTR reference ${utr} for School Office bank verification`,
  });

  return NextResponse.json({
    ok: true,
    status: "manual_verification_required",
    utrReference: utr,
  });
}
