import { z } from "zod";
import type { NextRequest } from "next/server";
import { ALLOWED_CLASSES } from "@/lib/types";

export const MAX_ENQUIRY_BODY_BYTES = 16 * 1024; // 16 KB

export const enquiryPayloadSchema = z
  .object({
    parent_name: z
      .string()
      .trim()
      .min(2, "Parent or guardian full name is required.")
      .max(120, "Parent or guardian full name must be 120 characters or fewer."),
    mobile: z
      .string()
      .transform((val) => val.replace(/\D/g, ""))
      .refine((val) => /^[6-9]\d{9}$/.test(val), {
        message: "Please provide a valid 10-digit Indian mobile number.",
      }),
    email: z
      .string()
      .trim()
      .max(160, "Email address must be 160 characters or fewer.")
      .optional()
      .default(""),
    student_name: z
      .string()
      .trim()
      .min(2, "Prospective student full name is required.")
      .max(120, "Prospective student full name must be 120 characters or fewer."),
    interested_class: z.enum(ALLOWED_CLASSES, {
      message: "Interested class must be between Pre-Nursery and Class X.",
    }),
    preferred_callback_method: z
      .enum(["Phone", "WhatsApp", "Email"])
      .default("Phone"),
    preferred_callback_time: z
      .string()
      .trim()
      .max(80, "Preferred callback time must be 80 characters or fewer.")
      .optional()
      .default(""),
    message: z
      .string()
      .trim()
      .max(1000, "Message must be 1000 characters or fewer.")
      .optional()
      .default(""),
    dpdp_consent: z.literal(true, {
      message: "DPDP Privacy Consent is required to submit this enquiry.",
    }),
    website_url: z.string().optional().default(""),
    turnstile_token: z.string().max(4096).optional().default(""),
    idempotency_key: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_-]{16,128}$/, "Invalid idempotency key.")
      .optional(),
    utm_source: z.string().trim().max(120).optional().default(""),
    utm_medium: z.string().trim().max(120).optional().default(""),
    utm_campaign: z.string().trim().max(120).optional().default(""),
    utm_content: z.string().trim().max(120).optional().default(""),
    landing_page: z.string().trim().max(200).optional().default(""),
  })
  .strict()
  .superRefine((data, ctx) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (data.preferred_callback_method === "Email" && !emailRegex.test(data.email)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "Please provide a valid email address for Email callback.",
      });
    } else if (data.email && !emailRegex.test(data.email)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "Please provide a valid email address.",
      });
    }
  });

export type ValidatedEnquiryPayload = z.infer<typeof enquiryPayloadSchema>;

/**
 * Reads a JSON request body using a bounded streaming reader so spoofed or
 * missing Content-Length headers cannot exhaust server memory.
 */
export async function readBoundedJsonBody(
  request: Request,
  maxBytes = MAX_ENQUIRY_BODY_BYTES
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; error: string }> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return {
      ok: false,
      status: 415,
      error: "Content-Type must be application/json.",
    };
  }

  if (!request.body) {
    return { ok: false, status: 400, error: "Empty request body." };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return {
          ok: false,
          status: 413,
          error: "Request payload exceeds maximum allowed size.",
        };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, status: 400, error: "Unable to read request body." };
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const rawText = new TextDecoder("utf-8", { fatal: true }).decode(merged);
    const parsed: unknown = JSON.parse(rawText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: "Invalid JSON object payload." };
    }
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, status: 400, error: "Malformed JSON payload." };
  }
}

export function isTrustedSameOriginRequest(request: NextRequest): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site" && fetchSite !== "none") {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    return true;
  }

  const allowedOrigins = new Set<string>();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (siteUrl) {
    try {
      allowedOrigins.add(new URL(siteUrl).origin);
    } catch {
      // Ignore invalid env
    }
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    allowedOrigins.add(`https://${vercelUrl}`);
  }
  if (process.env.NODE_ENV !== "production") {
    allowedOrigins.add("http://localhost:3000");
    allowedOrigins.add("http://127.0.0.1:3000");
    allowedOrigins.add("http://127.0.0.1:3011");
  }

  if (allowedOrigins.size === 0) {
    return origin === request.nextUrl.origin;
  }

  return allowedOrigins.has(origin) || origin === request.nextUrl.origin;
}
