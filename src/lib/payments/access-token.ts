import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

export function hashAccessToken(rawToken: string): string {
  return createHash("sha256").update(rawToken, "utf8").digest("hex");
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
      "id, payment_order_id, academic_session, applying_class, expires_at, consumed_at"
    )
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (error || !tokenRow) {
    return { ok: false, error: "Invalid payment access token." };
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
