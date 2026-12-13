import "server-only";
import type { PaymentEnvironment } from "@/lib/types";
import {
  checkYoupiHealth,
  createYoupiPaymentSession,
  getYoupiConfig,
  getYoupiPaymentStatus,
  isYoupiConfigured,
} from "@/lib/payments/youpi-pg";

export interface GatewayOrderData {
  order_id: string;
  client_order_id: string;
  amount: number; // INR rupees per mynkdev-21/upi-gateway OrderApiController
  currency: string;
  status: string;
  verified_by: string | null;
  environment: PaymentEnvironment;
  test: boolean;
  utr: string | null;
  submitted_utr: string | null;
  payment_url: string;
  paid_at: string | null;
  expires_at: string | null;
}

export interface GatewayConfig {
  environment: PaymentEnvironment;
  liveEnabled: boolean;
  mode: "http" | "mock";
  baseUrl: string;
  apiKey: string;
  apiSecret: string;
  manualReviewRequired: boolean;
}

export function getGatewayConfig(): GatewayConfig {
  const rawEnv = process.env.UPI_GATEWAY_ENV?.trim().toLowerCase();
  const environment: PaymentEnvironment = rawEnv === "live" ? "live" : "sandbox";
  const liveEnabled = process.env.UPI_GATEWAY_LIVE_ENABLED === "true";
  const mode = process.env.UPI_GATEWAY_MODE?.trim().toLowerCase() === "mock" ? "mock" : "http";
  const baseUrl = (process.env.UPI_GATEWAY_BASE_URL?.trim() || "").replace(/\/+$/, "");
  const apiKey = process.env.UPI_GATEWAY_API_KEY?.trim() || "";
  const apiSecret = process.env.UPI_GATEWAY_API_SECRET?.trim() || "";
  const manualReviewRequired = process.env.PAYMENT_REQUIRE_MANUAL_REVIEW !== "false";

  return {
    environment,
    liveEnabled,
    mode,
    baseUrl,
    apiKey,
    apiSecret,
    manualReviewRequired,
  };
}

export function assertGatewayReady(cfg: GatewayConfig): { ok: true } | { ok: false; error: string } {
  if (cfg.environment === "live" && !cfg.liveEnabled) {
    return {
      ok: false,
      error: "Live UPI payment collection is disabled by configuration.",
    };
  }
  if (cfg.mode === "mock") {
    return { ok: true };
  }
  if (!cfg.baseUrl || !cfg.apiKey || !cfg.apiSecret) {
    return {
      ok: false,
      error: "UPI Gateway credentials or base URL are not configured.",
    };
  }
  try {
    const parsed = new URL(cfg.baseUrl);
    if (parsed.protocol !== "https:") {
      return { ok: false, error: "UPI_GATEWAY_BASE_URL must use HTTPS." };
    }
  } catch {
    return { ok: false, error: "Invalid UPI_GATEWAY_BASE_URL." };
  }
  return { ok: true };
}

function validateCheckoutUrl(paymentUrl: string, baseUrl: string, mode: "http" | "mock"): boolean {
  if (mode === "mock" && paymentUrl.startsWith("/admissions/payment/")) {
    return true;
  }
  try {
    const target = new URL(paymentUrl);
    const expected = new URL(baseUrl);
    return target.protocol === "https:" && target.origin === expected.origin;
  } catch {
    return false;
  }
}

export async function createGatewayOrder(params: {
  amountPaise: number;
  clientOrderId: string;
  redirectUrl: string;
  note?: string;
}): Promise<{ ok: true; data: GatewayOrderData } | { ok: false; error: string; status: number }> {
  const cfg = getGatewayConfig();
  const amountInr = Number((params.amountPaise / 100).toFixed(2));
  if (!Number.isFinite(amountInr) || amountInr < 1) {
    return { ok: false, error: "Invalid payable amount.", status: 400 };
  }

  // Prefer YouPI-PG (Node.js open-source gateway) when YOUPI_API_URL is configured
  const youpiCfg = getYoupiConfig();
  if (cfg.mode !== "mock" && isYoupiConfigured(youpiCfg)) {
    const youpiRes = await createYoupiPaymentSession({
      orderId: params.clientOrderId,
      amountPaise: params.amountPaise,
      returnUrl: params.redirectUrl,
      description: params.note,
      idempotencyKey: params.clientOrderId,
    });
    if (!youpiRes.ok) {
      return youpiRes;
    }
    const statusLower = youpiRes.data.status.toLowerCase();
    return {
      ok: true,
      data: {
        order_id: youpiRes.data.paymentId,
        client_order_id: youpiRes.data.orderId || params.clientOrderId,
        amount: Number(youpiRes.data.amount || amountInr),
        currency: youpiRes.data.currency || "INR",
        status: statusLower === "success" ? "paid" : "pending",
        verified_by: null,
        environment: youpiCfg.environment,
        test: youpiCfg.environment === "sandbox",
        utr: null,
        submitted_utr: null,
        payment_url: youpiRes.data.checkoutUrl,
        paid_at: null,
        expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      },
    };
  }

  // Fallback to Direct UPI / UTR manual bank verification when external gateway is not connected
  if (cfg.mode !== "mock" && !cfg.baseUrl) {
    return {
      ok: true,
      data: {
        order_id: `DIRECT-${params.clientOrderId}`,
        client_order_id: params.clientOrderId,
        amount: amountInr,
        currency: "INR",
        status: "pending",
        verified_by: null,
        environment: cfg.environment,
        test: cfg.environment === "sandbox",
        utr: null,
        submitted_utr: null,
        payment_url: `/admissions/payment/${encodeURIComponent(params.clientOrderId)}`,
        paid_at: null,
        expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      },
    };
  }

  const ready = assertGatewayReady(cfg);
  if (!ready.ok) {
    return { ok: false, error: ready.error, status: 503 };
  }

  if (cfg.mode === "mock") {
    const mockOrderId = `MOCK-${params.clientOrderId}`;
    return {
      ok: true,
      data: {
        order_id: mockOrderId,
        client_order_id: params.clientOrderId,
        amount: amountInr,
        currency: "INR",
        status: "pending",
        verified_by: null,
        environment: "sandbox",
        test: true,
        utr: null,
        submitted_utr: null,
        payment_url: `/admissions/payment/${encodeURIComponent(params.clientOrderId)}?mockCheckout=1`,
        paid_at: null,
        expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      },
    };
  }

  try {
    const res = await fetch(`${cfg.baseUrl}/api/v1/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Api-Key": cfg.apiKey,
        "X-Api-Secret": cfg.apiSecret,
      },
      body: JSON.stringify({
        amount: amountInr,
        client_order_id: params.clientOrderId,
        note: params.note?.slice(0, 50) || "Sigma Admission Fee",
        redirect_url: params.redirectUrl,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: GatewayOrderData;
      message?: string;
    } | null;

    if (!res.ok || !json?.success || !json.data?.order_id || !json.data?.payment_url) {
      return {
        ok: false,
        error: json?.message || "Payment gateway rejected order creation.",
        status: res.status >= 400 ? res.status : 502,
      };
    }

    if (!validateCheckoutUrl(json.data.payment_url, cfg.baseUrl, cfg.mode)) {
      return {
        ok: false,
        error: "Gateway returned an untrusted checkout URL.",
        status: 502,
      };
    }

    return { ok: true, data: json.data };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return {
      ok: false,
      error: isTimeout
        ? "Payment gateway timed out while creating order."
        : "Unable to reach payment gateway.",
      status: isTimeout ? 504 : 502,
    };
  }
}

export async function getGatewayOrderStatus(
  orderNo: string
): Promise<{ ok: true; data: GatewayOrderData } | { ok: false; error: string; status: number }> {
  const cfg = getGatewayConfig();
  const youpiCfg = getYoupiConfig();
  if (cfg.mode !== "mock" && isYoupiConfigured(youpiCfg)) {
    const youpiRes = await getYoupiPaymentStatus(orderNo);
    if (!youpiRes.ok) {
      return youpiRes;
    }
    const d = youpiRes.data;
    const rawStatus = d.status.toUpperCase();
    const mappedStatus =
      rawStatus === "SUCCESS" || rawStatus === "RECONCILED"
        ? "paid"
        : rawStatus === "FAILED" || rawStatus === "CANCELLED"
          ? "failed"
          : rawStatus === "EXPIRED"
            ? "expired"
            : "pending";
    const isReconciled =
      d.settlementState === "RECONCILED" || (d.verificationLevel ?? 0) >= 2;

    return {
      ok: true,
      data: {
        order_id: d.paymentId,
        client_order_id: d.orderId,
        amount: Number(d.amount || 100),
        currency: d.currency || "INR",
        status: mappedStatus,
        verified_by: isReconciled ? "youpi_pg" : null,
        environment: youpiCfg.environment,
        test: youpiCfg.environment === "sandbox",
        utr: d.utr ?? null,
        submitted_utr: d.utr ?? null,
        payment_url: "",
        paid_at: d.completedAt ?? null,
        expires_at: null,
      },
    };
  }

  const ready = assertGatewayReady(cfg);
  if (!ready.ok) {
    return { ok: false, error: ready.error, status: 503 };
  }

  if (cfg.mode === "mock") {
    return {
      ok: true,
      data: {
        order_id: orderNo,
        client_order_id: orderNo.replace(/^MOCK-/, ""),
        amount: 100,
        currency: "INR",
        status: "pending",
        verified_by: null,
        environment: "sandbox",
        test: true,
        utr: null,
        submitted_utr: null,
        payment_url: "",
        paid_at: null,
        expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      },
    };
  }

  try {
    const res = await fetch(
      `${cfg.baseUrl}/api/v1/orders/${encodeURIComponent(orderNo)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          "X-Api-Key": cfg.apiKey,
          "X-Api-Secret": cfg.apiSecret,
        },
        signal: AbortSignal.timeout(10_000),
      }
    );

    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: GatewayOrderData;
      message?: string;
    } | null;

    if (!res.ok || !json?.success || !json.data?.order_id) {
      return {
        ok: false,
        error: json?.message || "Failed to retrieve gateway order status.",
        status: res.status >= 400 ? res.status : 502,
      };
    }

    return { ok: true, data: json.data };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return {
      ok: false,
      error: isTimeout
        ? "Payment gateway timed out during status check."
        : "Payment gateway unreachable.",
      status: isTimeout ? 504 : 502,
    };
  }
}

export async function checkGatewayHealth(): Promise<{
  healthStatus:
    | "OPERATIONAL"
    | "DEGRADED"
    | "UNAVAILABLE"
    | "CONFIG_MISSING"
    | "SANDBOX_ONLY";
  latencyMs: number | null;
  errorSummary: string;
}> {
  const cfg = getGatewayConfig();
  if (cfg.mode !== "mock" && isYoupiConfigured()) {
    return checkYoupiHealth();
  }
  if (cfg.mode === "mock") {
    return {
      healthStatus: "SANDBOX_ONLY",
      latencyMs: 1,
      errorSummary: "Mock sandbox adapter active (no external Laravel VPS attached).",
    };
  }

  const ready = assertGatewayReady(cfg);
  if (!ready.ok) {
    return {
      healthStatus: "CONFIG_MISSING",
      latencyMs: null,
      errorSummary: ready.error,
    };
  }

  const started = Date.now();
  try {
    const res = await fetch(`${cfg.baseUrl}/api/v1/accounts`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "X-Api-Key": cfg.apiKey,
        "X-Api-Secret": cfg.apiSecret,
      },
      signal: AbortSignal.timeout(5_000),
    });
    const latencyMs = Date.now() - started;
    if (!res.ok) {
      return {
        healthStatus: "DEGRADED",
        latencyMs,
        errorSummary: `Gateway returned HTTP ${res.status}`,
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
