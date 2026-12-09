import { randomUUID } from "node:crypto";
import { after, NextResponse, type NextRequest } from "next/server";
import {
  enqueueEnquiryEmails,
  processEmailOutboxBatch,
} from "@/lib/email-outbox";
import { checkEnquiryRateLimit, extractTrustedClientIp } from "@/lib/rate-limit";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { verifyTurnstileToken } from "@/lib/turnstile";
import {
  enquiryPayloadSchema,
  isTrustedSameOriginRequest,
  MAX_ENQUIRY_BODY_BYTES,
  readBoundedJsonBody,
} from "@/lib/validation/enquiry";

function generateReferenceNumber(): string {
  const year = new Date().getFullYear();
  const token = randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase();
  return `SPS-ENQ-${year}-${token}`;
}

export async function POST(request: NextRequest) {
  if (!isTrustedSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin enquiry submission is not permitted." },
      { status: 403 }
    );
  }

  const bodyResult = await readBoundedJsonBody(request, MAX_ENQUIRY_BODY_BYTES);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const parsed = enquiryPayloadSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message || "Invalid enquiry submission." },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Honeypot check
  if (data.website_url.trim() !== "") {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  }

  // Distributed rate limiting (no silent process-local fallback in production)
  const rateCheck = await checkEnquiryRateLimit(request);
  if (rateCheck.unavailable) {
    return NextResponse.json(
      {
        error:
          "Enquiry rate-limiting service is temporarily unavailable. Please try again shortly or call the School Office.",
      },
      { status: 503 }
    );
  }
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Too many enquiries submitted. Please try again in a few minutes." },
      { status: 429 }
    );
  }

  // Server-side Turnstile CAPTCHA verification
  const clientIp = extractTrustedClientIp(request);
  const turnstileResult = await verifyTurnstileToken({
    token: data.turnstile_token,
    remoteIp: clientIp,
  });
  if (!turnstileResult.ok) {
    return NextResponse.json(
      { error: turnstileResult.error || "Human verification failed." },
      { status: 400 }
    );
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      {
        error:
          "Enquiry database is not configured yet. Please contact the School Office directly.",
      },
      { status: 503 }
    );
  }

  const referenceNumber = generateReferenceNumber();
  const idempotencyKey = data.idempotency_key || null;

  const { data: inserted, error } = await supabaseAdmin
    .from("admission_enquiries")
    .insert({
      reference_number: referenceNumber,
      idempotency_key: idempotencyKey,
      parent_name: data.parent_name,
      mobile: data.mobile,
      email: data.email,
      student_name: data.student_name,
      interested_class: data.interested_class,
      preferred_callback_method: data.preferred_callback_method,
      preferred_callback_time: data.preferred_callback_time,
      message: data.message,
      dpdp_consent: true,
      consent_version: "DPDP-2023-v1",
      consent_recorded_at: new Date().toISOString(),
      status: "NEW",
      utm_source: data.utm_source,
      utm_medium: data.utm_medium,
      utm_campaign: data.utm_campaign,
      utm_content: data.utm_content,
      landing_page: data.landing_page,
    })
    .select("id, reference_number")
    .single();

  if (error) {
    // Handle concurrent or repeated idempotency key cleanly without overwriting or leaking private fields
    if (error.code === "23505" && idempotencyKey) {
      const { data: existing } = await supabaseAdmin
        .from("admission_enquiries")
        .select("reference_number")
        .eq("idempotency_key", idempotencyKey)
        .maybeSingle();

      if (existing?.reference_number) {
        return NextResponse.json(
          {
            reference_number: existing.reference_number,
            duplicate: true,
            notification_status: "QUEUED",
          },
          { status: 200 }
        );
      }
    }

    console.error("[api/enquiries] Database insert failed:", error.code);
    return NextResponse.json(
      { error: "Failed to save enquiry. Please try again." },
      { status: 500 }
    );
  }

  const outboxResult = await enqueueEnquiryEmails({
    enquiryId: inserted.id,
    deferProcessing: true,
    payload: {
      referenceNumber: inserted.reference_number,
      parentName: data.parent_name,
      studentName: data.student_name,
      interestedClass: data.interested_class,
      mobile: data.mobile,
      email: data.email,
      callbackMethod: data.preferred_callback_method,
      callbackTime: data.preferred_callback_time,
      message: data.message,
    },
  });

  if (outboxResult.queued) {
    after(async () => {
      await processEmailOutboxBatch(`req-${inserted.id.slice(0, 8)}`, 2);
    });
  }

  return NextResponse.json(
    {
      reference_number: inserted.reference_number,
      notification_status: outboxResult.immediateSent
        ? "SENT"
        : outboxResult.queued
          ? "QUEUED"
          : "PENDING_PROVIDER",
    },
    { status: 201 }
  );
}
