import { randomBytes } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  sendEnquiryAdminNotification,
  sendEnquiryParentConfirmation,
} from "@/lib/enquiry-email";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { ALLOWED_CLASSES, type AllowedClass } from "@/lib/types";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 5;
const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const existing = ipHits.get(ip) ?? [];
  const recent = existing.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    ipHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return false;
}

function generateReferenceNumber(): string {
  const year = new Date().getFullYear();
  const token = randomBytes(3).toString("hex").toUpperCase();
  return `SPS-ENQ-${year}-${token}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    // Honeypot check
    if (typeof body.website_url === "string" && body.website_url.trim() !== "") {
      return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
    }

    const parentName = String(body.parent_name ?? "").trim();
    const mobile = String(body.mobile ?? "").replace(/\D/g, "");
    const email = String(body.email ?? "").trim();
    const studentName = String(body.student_name ?? "").trim();
    const interestedClass = String(body.interested_class ?? "").trim();
    const callbackMethod = String(body.preferred_callback_method ?? "Phone").trim();
    const callbackTime = String(body.preferred_callback_time ?? "").trim();
    const message = String(body.message ?? "").trim();
    const dpdpConsent = body.dpdp_consent === true;

    if (parentName.length < 2) {
      return NextResponse.json(
        { error: "Parent or guardian full name is required." },
        { status: 400 }
      );
    }

    if (parentName.length > 120) {
      return NextResponse.json(
        { error: "Parent or guardian full name must be 120 characters or fewer." },
        { status: 400 }
      );
    }

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return NextResponse.json(
        { error: "Please provide a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    if (studentName.length < 2) {
      return NextResponse.json(
        { error: "Prospective student full name is required." },
        { status: 400 }
      );
    }

    if (studentName.length > 120) {
      return NextResponse.json(
        { error: "Prospective student full name must be 120 characters or fewer." },
        { status: 400 }
      );
    }

    if (!ALLOWED_CLASSES.includes(interestedClass as AllowedClass)) {
      return NextResponse.json(
        { error: "Interested class must be between Pre-Nursery and Class X." },
        { status: 400 }
      );
    }

    if (!["Phone", "WhatsApp", "Email"].includes(callbackMethod)) {
      return NextResponse.json(
        { error: "Invalid callback method." },
        { status: 400 }
      );
    }

    if (email.length > 160) {
      return NextResponse.json(
        { error: "Email address must be 160 characters or fewer." },
        { status: 400 }
      );
    }

    if (callbackMethod === "Email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please provide a valid email address for Email callback." },
        { status: 400 }
      );
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if (callbackTime.length > 80) {
      return NextResponse.json(
        { error: "Preferred callback time must be 80 characters or fewer." },
        { status: 400 }
      );
    }

    if (message.length > 1000) {
      return NextResponse.json(
        { error: "Message must be 1000 characters or fewer." },
        { status: 400 }
      );
    }

    if (!dpdpConsent) {
      return NextResponse.json(
        { error: "DPDP Privacy Consent is required to submit this enquiry." },
        { status: 400 }
      );
    }

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "Too many enquiries submitted. Please try again in a few minutes." },
        { status: 429 }
      );
    }

    const supabaseAdmin = createServiceRoleClient();
    if (!supabaseAdmin) {
      return NextResponse.json(
        {
          error:
            "Enquiry database is not configured yet. Please add Supabase credentials in .env.local or contact the School Office directly.",
        },
        { status: 503 }
      );
    }

    const referenceNumber = generateReferenceNumber();

    const { error } = await supabaseAdmin.from("admission_enquiries").insert({
      reference_number: referenceNumber,
      parent_name: parentName,
      mobile,
      email,
      student_name: studentName,
      interested_class: interestedClass,
      preferred_callback_method: callbackMethod,
      preferred_callback_time: callbackTime,
      message,
      dpdp_consent: true,
      status: "NEW",
      utm_source: String(body.utm_source ?? "").slice(0, 120),
      utm_medium: String(body.utm_medium ?? "").slice(0, 120),
      utm_campaign: String(body.utm_campaign ?? "").slice(0, 120),
      utm_content: String(body.utm_content ?? "").slice(0, 120),
      landing_page: String(body.landing_page ?? "").slice(0, 200),
    });

    if (error) {
      return NextResponse.json(
        { error: "Failed to save enquiry. Please try again." },
        { status: 500 }
      );
    }

    const emailPayload = {
      referenceNumber,
      parentName,
      studentName,
      interestedClass,
      mobile,
      email,
      callbackMethod,
      callbackTime,
      message,
    };

    await Promise.all([
      sendEnquiryAdminNotification(emailPayload),
      sendEnquiryParentConfirmation(emailPayload),
    ]);

    return NextResponse.json(
      { reference_number: referenceNumber },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
