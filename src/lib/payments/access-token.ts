import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export const FORM_ACCESS_COOKIE_NAME = "sps_form_access";
export const CHECKOUT_REF_COOKIE_NAME = "sps_checkout_ref";

function getCheckoutCookieSecret(): string {
  return (
    process.env.PAYMENT_TOKEN_PEPPER?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "sigma-dev-checkout-secret"
  );
}

export function signCheckoutReference(paymentReference: string): string {
  const ref = paymentReference.trim().toUpperCase();
  const sig = createHmac("sha256", getCheckoutCookieSecret())
    .update(ref, "utf8")
    .digest("hex");
  return `${ref}.${sig}`;
}

export function setCheckoutRefCookie(
  response: NextResponse,
  paymentReference: string
): void {
  response.cookies.set(CHECKOUT_REF_COOKIE_NAME, signCheckoutReference(paymentReference), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
}

export function hasValidCheckoutRefCookie(
  request: NextRequest,
  paymentReference: string
): boolean {
  const raw = request.cookies.get(CHECKOUT_REF_COOKIE_NAME)?.value?.trim() || "";
  if (!raw) return false;
  const dotIdx = raw.lastIndexOf(".");
  if (dotIdx <= 0) return false;
  const ref = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  if (ref !== paymentReference.trim().toUpperCase()) return false;
  if (!/^[a-fA-F0-9]{64}$/.test(sig)) return false;
  const expected = createHmac("sha256", getCheckoutCookieSecret())
    .update(ref, "utf8")
    .digest("hex");
  return timingSafeEqual(Buffer.from(sig.toLowerCase(), "hex"), Buffer.from(expected, "hex"));
}

export function hashAccessToken(rawToken: string): string {
  return createHash("sha256").update(rawToken, "utf8").digest("hex");
}

export function normalizeIndianMobile10(mobile: string): string {
  const digits = mobile.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function hashPayerMobile(paymentReference: string, mobile: string): string {
  const norm = normalizeIndianMobile10(mobile);
  if (!/^[6-9]\d{9}$/.test(norm)) return "";
  return createHash("sha256")
    .update(`${paymentReference.trim().toUpperCase()}:${norm}`, "utf8")
    .digest("hex");
}

export function verifyPayerMobileHash(
  paymentReference: string,
  mobile: string,
  expectedHash: string
): boolean {
  if (!expectedHash) return false;
  const actual = hashPayerMobile(paymentReference, mobile);
  if (!actual || actual.length !== expectedHash.length) return false;
  return timingSafeEqual(Buffer.from(actual, "hex"), Buffer.from(expectedHash, "hex"));
}

export function setFormAccessCookie(
  response: NextResponse,
  rawToken: string,
  expiresAt: string
): void {
  response.cookies.set(FORM_ACCESS_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export function clearFormAccessCookie(response: NextResponse): void {
  response.cookies.set(FORM_ACCESS_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Reads form access token ONLY from HttpOnly cookie, Authorization Bearer header,
 * or request body. Never reads tokens from URL query parameters.
 */
export function readFormAccessToken(
  request: NextRequest,
  bodyToken?: string
): string {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookieToken = request.cookies.get(FORM_ACCESS_COOKIE_NAME)?.value?.trim();
  if (cookieToken) return cookieToken;
  return bodyToken?.trim() || "";
}

export async function issueApplicationAccessToken(
  supabaseAdmin: SupabaseClient,
  params: {
    paymentOrderId: string;
    academicSession: string;
    applyingClass: string;
    ttlMinutes?: number;
  }
): Promise<{ rawToken: string; expiresAt: string } | null> {
  const ttlMinutes = params.ttlMinutes ?? 120;
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashAccessToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlMinutes * 60_000).toISOString();

  const { error } = await supabaseAdmin
    .from("admission_access_tokens")
    .upsert(
      {
        token_hash: tokenHash,
        payment_order_id: params.paymentOrderId,
        academic_session: params.academicSession,
        applying_class: params.applyingClass,
        expires_at: expiresAt,
        consumed_at: null,
        revoked_at: null,
        revoked_reason: "",
      },
      { onConflict: "payment_order_id" }
    );

  if (error) {
    console.error("[payment-token] issue_failed", { code: error.code });
    return null;
  }

  return { rawToken, expiresAt };
}

export async function verifyApplicationAccessToken(
  supabaseAdmin: SupabaseClient,
  params: {
    rawToken: string;
    academicSession?: string;
    applyingClass?: string;
  }
): Promise<
  | {
      ok: true;
      tokenId: string;
      paymentOrderId: string;
      academicSession: string;
      applyingClass: string;
    }
  | { ok: false; error: string }
> {
  if (!params.rawToken || params.rawToken.length < 32) {
    return { ok: false, error: "Missing or invalid payment access token." };
  }

  const tokenHash = hashAccessToken(params.rawToken);
  const { data: tokenRow, error } = await supabaseAdmin
    .from("admission_access_tokens")
    .select(
      "id, payment_order_id, academic_session, applying_class, expires_at, consumed_at, revoked_at"
    )
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (error || !tokenRow) {
    return { ok: false, error: "Invalid payment access token." };
  }

  if (tokenRow.revoked_at) {
    return {
      ok: false,
      error: "This form access session was revoked. Please resume using your payment reference.",
    };
  }

  if (tokenRow.consumed_at) {
    return {
      ok: false,
      error: "This payment access token has already been used.",
    };
  }

  if (new Date(tokenRow.expires_at).getTime() <= Date.now()) {
    return { ok: false, error: "Payment access token has expired." };
  }

  if (
    params.academicSession &&
    tokenRow.academic_session !== params.academicSession
  ) {
    return { ok: false, error: "Token academic session mismatch." };
  }

  if (params.applyingClass && tokenRow.applying_class !== params.applyingClass) {
    return { ok: false, error: "Token applying class mismatch." };
  }

  const { data: order } = await supabaseAdmin
    .from("admission_payment_orders")
    .select("id, payment_status")
    .eq("id", tokenRow.payment_order_id)
    .maybeSingle();

  if (!order || order.payment_status !== "paid") {
    return { ok: false, error: "Associated payment is not verified as paid." };
  }

  return {
    ok: true,
    tokenId: tokenRow.id,
    paymentOrderId: tokenRow.payment_order_id,
    academicSession: tokenRow.academic_session,
    applyingClass: tokenRow.applying_class,
  };
}

export async function consumeApplicationAccessToken(
  supabaseAdmin: SupabaseClient,
  params: {
    tokenId: string;
    paymentOrderId: string;
    applicationId: string;
  }
): Promise<boolean> {
  const nowIso = new Date().toISOString();
  const { data, error } = await supabaseAdmin
    .from("admission_access_tokens")
    .update({
      consumed_at: nowIso,
      admission_application_id: params.applicationId,
    })
    .eq("id", params.tokenId)
    .is("consumed_at", null)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return false;
  }

  await supabaseAdmin
    .from("admission_payment_orders")
    .update({ admission_application_id: params.applicationId })
    .eq("id", params.paymentOrderId);

  return true;
}
