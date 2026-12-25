import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export const FORM_ACCESS_COOKIE_NAME = "sps_form_access";
export const CHECKOUT_REF_COOKIE_NAME = "sps_checkout_ref";

function getCheckoutCookieSecret(): string {
  const secret =
    process.env.PAYMENT_TOKEN_PEPPER?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Missing PAYMENT_TOKEN_PEPPER or SUPABASE_SERVICE_ROLE_KEY in production."
    );
  }
  return "sigma-dev-checkout-secret";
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

export async function issueIndependentAdmissionSession(
  supabaseAdmin: SupabaseClient,
  params: {
    academicSession: string;
    applyingClass: string;
    parentEmail: string;
    ttlMinutes?: number;
  }
): Promise<{ sessionId: string; rawToken: string; expiresAt: string } | null> {
  const ttlMinutes = params.ttlMinutes ?? 60 * 24 * 30;
  const rawToken = `sps_sess_${randomBytes(32).toString("hex")}`;
  const tokenHash = hashAccessToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString();
  const emailNorm = params.parentEmail.trim().toLowerCase();

  // Reuse existing active unsubmitted session for this email + academic session
  const { data: existing } = await supabaseAdmin
    .from("admission_sessions")
    .select("id")
    .eq("parent_email_normalized", emailNorm)
    .eq("academic_session", params.academicSession)
    .is("revoked_at", null)
    .is("admission_application_id", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let sessionId = existing?.id ?? null;

  if (sessionId) {
    const { error: updateErr } = await supabaseAdmin
      .from("admission_sessions")
      .update({
        session_token_hash: tokenHash,
        expires_at: expiresAt,
      })
      .eq("id", sessionId);
    if (updateErr) {
      console.error("[admission-session] update_failed", { code: updateErr.code });
      return null;
    }
  } else {
    const { data: created, error: insertErr } = await supabaseAdmin
      .from("admission_sessions")
      .insert({
        academic_session: params.academicSession,
        applying_class: params.applyingClass,
        parent_email: params.parentEmail.trim(),
        parent_email_normalized: emailNorm,
        session_token_hash: tokenHash,
        form_status: "session_active",
        expires_at: expiresAt,
      })
      .select("id")
      .single();
    if (insertErr || !created) {
      console.error("[admission-session] insert_failed", { code: insertErr?.code });
      return null;
    }
    sessionId = created.id;
  }

  // Ensure draft shell exists
  await supabaseAdmin.from("admission_form_drafts").upsert(
    {
      admission_session_id: sessionId,
      academic_session: params.academicSession,
      applying_class: params.applyingClass,
      form_status: "draft",
    },
    { onConflict: "admission_session_id", ignoreDuplicates: true }
  );

  return { sessionId, rawToken, expiresAt };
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
      admissionSessionId: string | null;
      paymentOrderId: string | null;
      academicSession: string;
      applyingClass: string;
      parentEmail?: string;
    }
  | { ok: false; error: string }
> {
  if (!params.rawToken || params.rawToken.length < 32) {
    return { ok: false, error: "Missing or invalid admission session token." };
  }

  const tokenHash = hashAccessToken(params.rawToken);

  if (params.rawToken.startsWith("sps_sess_")) {
    const { data: sessRow, error: sessErr } = await supabaseAdmin
      .from("admission_sessions")
      .select(
        "id, academic_session, applying_class, parent_email, legacy_payment_order_id, admission_application_id, expires_at, revoked_at"
      )
      .eq("session_token_hash", tokenHash)
      .maybeSingle();

    if (sessErr || !sessRow) {
      return { ok: false, error: "Invalid admission session." };
    }
    if (sessRow.revoked_at) {
      return { ok: false, error: "This admission session was revoked." };
    }
    if (sessRow.admission_application_id) {
      return {
        ok: false,
        error: "An application has already been submitted for this session.",
      };
    }
    if (new Date(sessRow.expires_at).getTime() <= Date.now()) {
      return {
        ok: false,
        error: "Your admission session expired. Please verify your email again to resume.",
      };
    }
    if (
      params.academicSession &&
      sessRow.academic_session !== params.academicSession
    ) {
      return {
        ok: false,
        error: "Session academic year does not match the submitted application.",
      };
    }

    return {
      ok: true,
      tokenId: sessRow.id,
      admissionSessionId: sessRow.id,
      paymentOrderId: sessRow.legacy_payment_order_id ?? null,
      academicSession: sessRow.academic_session,
      applyingClass: sessRow.applying_class,
      parentEmail: sessRow.parent_email,
    };
  }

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
    admissionSessionId: null,
    paymentOrderId: tokenRow.payment_order_id,
    academicSession: tokenRow.academic_session,
    applyingClass: tokenRow.applying_class,
  };
}

export async function consumeApplicationAccessToken(
  supabaseAdmin: SupabaseClient,
  params: {
    tokenId: string;
    admissionSessionId?: string | null;
    paymentOrderId?: string | null;
    applicationId: string;
  }
): Promise<boolean> {
  if (params.admissionSessionId) {
    const { data, error } = await supabaseAdmin
      .from("admission_sessions")
      .update({
        admission_application_id: params.applicationId,
        form_status: "submitted",
      })
      .eq("id", params.admissionSessionId)
      .is("admission_application_id", null)
      .select("id")
      .maybeSingle();

    return !error && Boolean(data);
  }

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

  if (params.paymentOrderId) {
    await supabaseAdmin
      .from("admission_payment_orders")
      .update({ admission_application_id: params.applicationId })
      .eq("id", params.paymentOrderId);
  }

  return true;
}
