import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentEnvironment } from "@/lib/types";

export interface YoupiConfig {
  environment: PaymentEnvironment;
  liveEnabled: boolean;
  apiUrl: string;
  merchantId: string;
  apiKey: string;
  webhookSecret: string;
  manualReviewRequired: boolean;
}

export interface YoupiCreatePaymentResponse {
  paymentId: string;
  orderId: string;
  amount: string;
  amountPaise?: string | number;
  currency?: string;
  status: string;
  queuePosition?: number;
  checkoutUrl: string;
}

export interface YoupiPaymentDetailsResponse {
  paymentId: string;
  orderId: string;
  amount: string;
  amountPaise?: string | number;
  currency?: string;
  status: string;
  method?: string;
  verificationLevel?: number;
  settlementState?: string;
  utr?: string | null;
  completedAt?: string | null;
  metadata?: Record<string, unknown>;
}

export function getYoupiConfig(): YoupiConfig {
  const rawEnv = process.env.YOUPI_ENV?.trim().toLowerCase();
  const environment: PaymentEnvironment = rawEnv === "live" ? "live" : "sandbox";
  const liveEnabled = process.env.YOUPI_LIVE_ENABLED === "true";
  const apiUrl = (process.env.YOUPI_API_URL?.trim() || "").replace(/\/+$/, "");
  const merchantId = process.env.YOUPI_MERCHANT_ID?.trim() || "";
  const apiKey = process.env.YOUPI_MERCHANT_API_KEY?.trim() || "";
  const webhookSecret = process.env.YOUPI_WEBHOOK_SECRET?.trim() || "";
  const manualReviewRequired = process.env.PAYMENT_REQUIRE_MANUAL_REVIEW !== "false";

  return {
    environment,
    liveEnabled,
    apiUrl,
    merchantId,
    apiKey,
    webhookSecret,
    manualReviewRequired,
  };
}

export function isYoupiConfigured(cfg: YoupiConfig = getYoupiConfig()): boolean {
  return Boolean(cfg.apiUrl);
}

export function assertYoupiReady(
  cfg: YoupiConfig = getYoupiConfig()
): { ok: true } | { ok: false; error: string } {
  if (cfg.environment === "live" && !cfg.liveEnabled) {
    return {
      ok: false,
      error: "Live YouPI-PG payment collection is disabled by configuration.",
    };
  }
  if (!cfg.apiUrl) {
    return {
      ok: false,
      error: "YOUPI_API_URL is not configured.",
    };
  }
  try {
    const parsed = new URL(cfg.apiUrl);
    const isLocalhost =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    if (parsed.protocol !== "https:" && !isLocalhost) {
      return { ok: false, error: "YOUPI_API_URL must use HTTPS." };
    }
  } catch {
    return { ok: false, error: "Invalid YOUPI_API_URL." };
  }
  return { ok: true };
}

function validateYoupiCheckoutUrl(checkoutUrl: string, apiUrl: string): boolean {
  try {
    const target = new URL(checkoutUrl);
    const expected = new URL(apiUrl);
    const isLocalhost =
      target.hostname === "localhost" || target.hostname === "127.0.0.1";
    if (target.protocol !== "https:" && !isLocalhost) {
      return false;
    }
    return target.origin === expected.origin;
  } catch {
    return false;
  }
}

function buildYoupiHeaders(
  cfg: YoupiConfig,
  extra?: Record<string, string>
): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (cfg.merchantId) {
    headers["X-Merchant-Id"] = cfg.merchantId;
  }
  if (cfg.apiKey) {
    headers["X-Api-Key"] = cfg.apiKey;
    headers["Authorization"] = `Bearer ${cfg.apiKey}`;
  }
  if (extra) {
    Object.assign(headers, extra);
  }
  return headers;
}

export async function createYoupiPaymentSession(params: {
  orderId: string;
  amountPaise: number;
  returnUrl: string;
  description?: string;
  idempotencyKey?: string;
  customer?: {
    name?: string;
    email?: string;
    phoneNumber?: string;
  };
  metadata?: Record<string, unknown>;
}): Promise<
  | { ok: true; data: YoupiCreatePaymentResponse }
  | { ok: false; error: string; status: number }
> {
  const cfg = getYoupiConfig();
  const ready = assertYoupiReady(cfg);
  if (!ready.ok) {
    return { ok: false, error: ready.error, status: 503 };
  }

  const amountStr = (params.amountPaise / 100).toFixed(2);
  if (!Number.isFinite(params.amountPaise) || params.amountPaise < 100) {
    return { ok: false, error: "Invalid payable amount.", status: 400 };
  }

  const extraHeaders: Record<string, string> = {};
  if (params.idempotencyKey) {
    extraHeaders["Idempotency-Key"] = params.idempotencyKey;
  }

  try {
    const res = await fetch(`${cfg.apiUrl}/api/v1/payments`, {
      method: "POST",
      headers: buildYoupiHeaders(cfg, extraHeaders),
      body: JSON.stringify({
        orderId: params.orderId,
        amount: amountStr,
        currency: "INR",
        description: params.description?.slice(0, 120) || "Sigma Admission Form Fee",
        returnUrl: params.returnUrl,
        ...(params.customer ? { customer: params.customer } : {}),
        ...(params.metadata ? { metadata: params.metadata } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });

    const json = (await res.json().catch(() => null)) as
      | (YoupiCreatePaymentResponse & { error?: string; message?: string })
      | null;

    if (!res.ok || !json?.paymentId || !json?.checkoutUrl) {
      return {
        ok: false,
        error: json?.message || json?.error || "YouPI-PG rejected payment creation.",
        status: res.status >= 400 ? res.status : 502,
      };
    }

    if (!validateYoupiCheckoutUrl(json.checkoutUrl, cfg.apiUrl)) {
      return {
        ok: false,
        error: "YouPI-PG returned an untrusted checkout URL.",
        status: 502,
      };
    }

    return { ok: true, data: json };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return {
      ok: false,
      error: isTimeout
        ? "YouPI-PG timed out while creating payment session."
        : "Unable to reach YouPI-PG service.",
      status: isTimeout ? 504 : 502,
    };
  }
}

export async function getYoupiPaymentStatus(
  paymentId: string
): Promise<
  | { ok: true; data: YoupiPaymentDetailsResponse }
  | { ok: false; error: string; status: number }
> {
  const cfg = getYoupiConfig();
  const ready = assertYoupiReady(cfg);
  if (!ready.ok) {
    return { ok: false, error: ready.error, status: 503 };
  }

  try {
    const res = await fetch(
      `${cfg.apiUrl}/api/v1/payments/${encodeURIComponent(paymentId)}`,
      {
        method: "GET",
        headers: buildYoupiHeaders(cfg),
        signal: AbortSignal.timeout(10_000),
      }
    );

    const json = (await res.json().catch(() => null)) as
      | (YoupiPaymentDetailsResponse & { error?: string; message?: string })
      | null;

    if (!res.ok || !json?.paymentId) {
      return {
        ok: false,
        error: json?.message || json?.error || "Failed to retrieve YouPI-PG payment status.",
        status: res.status >= 400 ? res.status : 502,
      };
    }

    return { ok: true, data: json };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return {
      ok: false,
      error: isTimeout
        ? "YouPI-PG timed out during status check."
        : "YouPI-PG unreachable.",
      status: isTimeout ? 504 : 502,
    };
  }
}

export async function checkYoupiHealth(): Promise<{
  healthStatus:
    | "OPERATIONAL"
    | "DEGRADED"
    | "UNAVAILABLE"
    | "CONFIG_MISSING"
    | "SANDBOX_ONLY";
  latencyMs: number | null;
  errorSummary: string;
}> {
  const cfg = getYoupiConfig();
  const ready = assertYoupiReady(cfg);
  if (!ready.ok) {
    return {
      healthStatus: "CONFIG_MISSING",
      latencyMs: null,
      errorSummary: ready.error,
    };
  }

  const started = Date.now();
  try {
    const res = await fetch(`${cfg.apiUrl}/health`, {
      method: "GET",
      headers: buildYoupiHeaders(cfg),
      signal: AbortSignal.timeout(5_000),
    });
    const latencyMs = Date.now() - started;
    if (!res.ok && res.status !== 404) {
      return {
        healthStatus: "DEGRADED",
        latencyMs,
        errorSummary: `YouPI-PG returned HTTP ${res.status}`,
      };
    }
    return {
      healthStatus: cfg.environment === "sandbox" ? "SANDBOX_ONLY" : "OPERATIONAL",
      latencyMs,
      errorSummary: "",
    };
  } catch (err) {
    return {
      healthStatus: "UNAVAILABLE",
      latencyMs: Date.now() - started,
      errorSummary: err instanceof Error ? err.message : "Network error",
    };
  }
}

export type YoupiWebhookVerificationResult =
  | { ok: true }
  | {
      ok: false;
      reason: "MALFORMED" | "INVALID_SIGNATURE" | "MISSING_SECRET";
    };

/**
 * Verifies YouPI-PG X-Gateway-Signature header (`sha256=<hex>`)
 * over the exact raw request body using HMAC-SHA256.
 */
export function verifyYoupiWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string | null | undefined;
  secret: string;
}): YoupiWebhookVerificationResult {
  const { rawBody, signatureHeader, secret } = params;

  if (!secret || !secret.trim()) {
    return { ok: false, reason: "MISSING_SECRET" };
  }

  if (!signatureHeader || !signatureHeader.trim()) {
    return { ok: false, reason: "MALFORMED" };
  }

  const normalizedHeader = signatureHeader.trim();
  const hexPart = normalizedHeader.startsWith("sha256=")
    ? normalizedHeader.slice("sha256=".length).trim()
    : normalizedHeader;

  if (!/^[a-fA-F0-9]{64}$/.test(hexPart)) {
    return { ok: false, reason: "MALFORMED" };
  }

  const expectedHex = createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  const actualBuf = Buffer.from(hexPart.toLowerCase(), "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");

  if (
    actualBuf.length !== expectedBuf.length ||
    !timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return { ok: false, reason: "INVALID_SIGNATURE" };
  }

  return { ok: true };
}
