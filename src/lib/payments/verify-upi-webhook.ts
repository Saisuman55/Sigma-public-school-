import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentEnvironment } from "@/lib/types";

export const WEBHOOK_TOLERANCE_SECONDS = 300; // 5 minutes per WebhookSignature.php

export interface ParsedSignatureHeader {
  t: number;
  v1: string;
}

export function parseUpiSignatureHeader(
  header: string | null | undefined
): ParsedSignatureHeader | null {
  if (!header || !header.trim()) return null;

  const items: Record<string, string> = {};
  const allowedKeys = new Set(["t", "v1"]);

  for (const rawPair of header.trim().split(",")) {
    const pair = rawPair.trim();
    if (!pair) return null;

    const parts = pair.split("=");
    if (parts.length !== 2) return null;

    const key = parts[0].trim();
    const val = parts[1].trim();
    if (!key || !val || !allowedKeys.has(key) || key in items) {
      return null;
    }
    items[key] = val;
  }

  if (!items.t || !items.v1) return null;
  if (!/^\d+$/.test(items.t)) return null;
  if (!/^[a-fA-F0-9]{64}$/.test(items.v1)) return null;

  const timestamp = Number.parseInt(items.t, 10);
  if (!Number.isFinite(timestamp) || timestamp <= 0) return null;

  return { t: timestamp, v1: items.v1.toLowerCase() };
}

export function getWebhookSecretForEnvironment(
  environment: PaymentEnvironment
): string {
  if (environment === "live") {
    return process.env.UPI_GATEWAY_WEBHOOK_SECRET_LIVE?.trim() || "";
  }
  return process.env.UPI_GATEWAY_WEBHOOK_SECRET_SANDBOX?.trim() || "";
}

export type WebhookVerificationResult =
  | { ok: true; timestamp: number }
  | {
      ok: false;
      reason: "MALFORMED" | "EXPIRED_TIMESTAMP" | "INVALID_SIGNATURE" | "MISSING_SECRET";
    };

/**
 * Verifies mynkdev-21/upi-gateway X-Signature header over exact raw request body.
 * Input signed: `${timestamp}.${rawBody}` using HMAC-SHA256.
 */
export function verifyUpiWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string | null | undefined;
  secret: string;
  toleranceSeconds?: number;
  nowSeconds?: number;
}): WebhookVerificationResult {
  const {
    rawBody,
    signatureHeader,
    secret,
    toleranceSeconds = WEBHOOK_TOLERANCE_SECONDS,
    nowSeconds = Math.floor(Date.now() / 1000),
  } = params;

  if (!secret || !secret.trim()) {
    return { ok: false, reason: "MISSING_SECRET" };
  }

  const parsed = parseUpiSignatureHeader(signatureHeader);
  if (!parsed) {
    return { ok: false, reason: "MALFORMED" };
  }

  if (Math.abs(nowSeconds - parsed.t) > toleranceSeconds) {
    return { ok: false, reason: "EXPIRED_TIMESTAMP" };
  }

  const expectedHex = createHmac("sha256", secret)
    .update(`${parsed.t}.${rawBody}`, "utf8")
    .digest("hex");

  const actualBuf = Buffer.from(parsed.v1, "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");

  if (
    actualBuf.length !== expectedBuf.length ||
    !timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return { ok: false, reason: "INVALID_SIGNATURE" };
  }

  return { ok: true, timestamp: parsed.t };
}
