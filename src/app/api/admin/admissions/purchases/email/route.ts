import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { processEmailOutboxBatch } from "@/lib/email-outbox";
import { deliverEmail, escapeHtml, isValidEmailAddress } from "@/lib/enquiry-email";
import {
  PAYMENT_ADMIN_ROLES,
  requireStrictPaymentApi,
} from "@/lib/payments/admin-auth";
import { buildPaymentConfirmedEmailContent } from "@/lib/payments/entitlement-service";
import { recordPaymentAudit } from "@/lib/payments/payment-service";
import { createServiceRoleClient } from "@/lib/supabase/admin";

const actionSchema = z
  .object({
    paymentOrderId: z.string().uuid(),
    mode: z.enum(["RESEND_CONFIRMATION", "SEND_RECOVERY_LINK"]),
  })
  .strict();

export async function POST(request: NextRequest) {
  const guard = await requireStrictPaymentApi(PAYMENT_ADMIN_ROLES);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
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

  if (!order || order.payment_status !== "paid") {
    return NextResponse.json(
      { error: "Only verified paid form purchases can receive confirmation or recovery emails." },
      { status: 400 }
    );
  }

  if (!order.parent_email || !isValidEmailAddress(order.parent_email)) {
    return NextResponse.json(
      { error: "No valid parent email recorded for this purchase." },
      { status: 400 }
    );
  }

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://sigmaschoolkhordha.com";

  if (parsed.data.mode === "RESEND_CONFIRMATION") {
    const { data: existingOutbox } = await supabaseAdmin
      .from("email_outbox")
      .select("id")
      .eq("payment_order_id", order.id)
      .eq("email_kind", "ADMISSION_FORM_PAYMENT_CONFIRMED")
      .maybeSingle();

    if (existingOutbox) {
      await supabaseAdmin
        .from("email_outbox")
        .update({
          status: "PENDING",
          next_retry_at: new Date().toISOString(),
          last_error: "",
        })
        .eq("id", existingOutbox.id);
    } else {
      const { subject, textBody, htmlBody } = buildPaymentConfirmedEmailContent({
        academicSession: order.academic_session,
        amountPaise: order.amount_paise,
        paymentReference: order.payment_reference,
        verifiedAtIso: order.verified_at || order.paid_at || new Date().toISOString(),
        parentEmail: order.parent_email,
        siteUrl,
      });
      await supabaseAdmin.from("email_outbox").insert({
        payment_order_id: order.id,
        email_kind: "ADMISSION_FORM_PAYMENT_CONFIRMED",
        recipient_email: order.parent_email,
        subject,
        text_body: textBody,
        html_body: htmlBody,
        status: "PENDING",
      });
    }

    await processEmailOutboxBatch("admin-resend-payment-confirm", 5);
  } else {
    const applyUrl = `${siteUrl.replace(/\/+$/, "")}/admissions/apply`;
    await deliverEmail({
      to: order.parent_email,
      subject: "Sigma Public School – Resume Your Purchased Admission Form",
      text: `Dear Parent/Guardian,\n\nYour ₹100 Admission Form purchase (${order.payment_reference}, Session ${order.academic_session}) is active. Open ${applyUrl} and verify your email address (${order.parent_email}) to securely resume your form without paying again.\n\nRegards,\nSigma Public School, Khordha`,
      html: `<p>Dear Parent/Guardian,</p><p>Your ₹100 Admission Form purchase (<strong>${escapeHtml(order.payment_reference)}</strong>, Session ${escapeHtml(order.academic_session)}) is active.</p><p><a href="${escapeHtml(applyUrl)}">Open Online Admission Form</a> and verify your email address (<strong>${escapeHtml(order.parent_email)}</strong>) to securely resume your form without paying again.</p><p>Regards,<br/>Sigma Public School, Khordha</p>`,
      messageId: `<recovery-${order.id}-${Date.now()}@sigmapublicschool.local>`,
    });
  }

  await recordPaymentAudit(supabaseAdmin, {
    paymentOrderId: order.id,
    paymentReference: order.payment_reference,
    actorUserId: guard.auth.userId,
    actorRole: guard.auth.role,
    action: parsed.data.mode,
    reason: `Admin triggered ${parsed.data.mode} to ${order.parent_email}`,
  });

  return NextResponse.json({ ok: true });
}
