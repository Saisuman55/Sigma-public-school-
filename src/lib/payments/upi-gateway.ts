import "server-only";
import type { PaymentEnvironment } from "@/lib/types";
import {
  assertYoupiReady,
  checkYoupiHealth,
  createYoupiPaymentSession,
  getYoupiConfig,
  getYoupiPaymentStatus,
  isYoupiConfigured,
} from "@/lib/payments/youpi-pg";

export type ActivePaymentProvider =
  | "youpi_pg"
  | "upi_gateway"
  | "direct_upi"
  | "mock"
  | "unconfigured";

export interface PaymentRuntimeResolution {
  provider: ActivePaymentProvider;
  environment: PaymentEnvironment;
  liveEnabled: boolean;
  manualReviewRequired: boolean;
  ready: boolean;
  error?: string;
  directUpiConfigured: boolean;
  youpiConfigured: boolean;
  youpiWebhookConfigured: boolean;
  upiGatewayConfigured: boolean;
}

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

export function resolveActivePaymentRuntime(): PaymentRuntimeResolution {
  const cfg = getGatewayConfig();
  const youpiCfg = getYoupiConfig();
  const directVpa = process.env.DIRECT_UPI_VPA?.trim() || "";
  const directUpiConfigured = Boolean(directVpa);
  const youpiConfigured = isYoupiConfigured(youpiCfg);
  const youpiWebhookConfigured = Boolean(youpiCfg.webhookSecret);
  const upiGatewayConfigured = Boolean(cfg.baseUrl);
  const manualReviewRequired = process.env.PAYMENT_REQUIRE_MANUAL_REVIEW !== "false";

  if (cfg.mode === "mock") {
    return {
      provider: "mock",
      environment: "sandbox",
      liveEnabled: false,
      manualReviewRequired,
      ready: true,
      directUpiConfigured,
      youpiConfigured,
      youpiWebhookConfigured,
      upiGatewayConfigured,
    };
  }

  // 1. YouPI-PG when YOUPI_API_URL is explicitly configured
  if (youpiConfigured) {
    const check = assertYoupiReady(youpiCfg);
    return {
      provider: "youpi_pg",
      environment: youpiCfg.environment,
      liveEnabled: youpiCfg.liveEnabled,
      manualReviewRequired,
      ready: check.ok,
      ...(check.ok ? {} : { error: check.error }),
      directUpiConfigured,
      youpiConfigured,
      youpiWebhookConfigured,
      upiGatewayConfigured,
    };
  }

  // 2. Existing UPI Gateway when UPI_GATEWAY_BASE_URL is configured
  if (upiGatewayConfigured) {
    const check = assertGatewayReady(cfg);
    return {
      provider: "upi_gateway",
      environment: cfg.environment,
      liveEnabled: cfg.liveEnabled,
      manualReviewRequired,
      ready: check.ok,
      ...(check.ok ? {} : { error: check.error }),
      directUpiConfigured,
      youpiConfigured,
      youpiWebhookConfigured,
      upiGatewayConfigured,
    };
  }

  // 3. Direct UPI when DIRECT_UPI_VPA is configured
  if (directUpiConfigured) {
    const directEnv: PaymentEnvironment =
      process.env.DIRECT_UPI_ENV?.trim().toLowerCase() === "live"
        ? "live"
        : "sandbox";
    const liveEnabled = process.env.UPI_GATEWAY_LIVE_ENABLED === "true";
    const validVpa = /^[\w.\-]{2,}@[a-zA-Z0-9.\-]{2,}$/.test(directVpa);

    if (!validVpa) {
      return {
        provider: "direct_upi",
        environment: directEnv,
        liveEnabled,
        manualReviewRequired: true,
        ready: false,
        error: "Invalid DIRECT_UPI_VPA format.",
        directUpiConfigured,
        youpiConfigured,
        youpiWebhookConfigured,
        upiGatewayConfigured,
      };
    }

    if (directEnv === "live" && !liveEnabled) {
      return {
        provider: "direct_upi",
        environment: directEnv,
        liveEnabled,
        manualReviewRequired: true,
        ready: false,
        error:
          "Live Direct UPI collection is disabled by configuration (set UPI_GATEWAY_LIVE_ENABLED=true).",
        directUpiConfigured,
        youpiConfigured,
        youpiWebhookConfigured,
        upiGatewayConfigured,
      };
    }

    return {
      provider: "direct_upi",
      environment: directEnv,
      liveEnabled,
      manualReviewRequired: true,
      ready: true,
      directUpiConfigured,
      youpiConfigured,
      youpiWebhookConfigured,
      upiGatewayConfigured,
    };
  }

  return {
    provider: "unconfigured",
    environment: "sandbox",
    liveEnabled: false,
    manualReviewRequired,
    ready: false,
    error: "No payment provider is configured.",
    directUpiConfigured,
    youpiConfigured,
    youpiWebhookConfigured,
    upiGatewayConfigured,
  };
}

export async function createGatewayOrder(params: {
  amountPaise: number;
  clientOrderId: string;
  redirectUrl: string;
  note?: string;
}): Promise<{ ok: true; data: GatewayOrderData } | { ok: false; error: string; status: number }> {
  const runtime = resolveActivePaymentRuntime();
  const amountInr = Number((params.amountPaise / 100).toFixed(2));
  if (!Number.isFinite(amountInr) || amountInr < 1) {
    return { ok: false, error: "Invalid payable amount.", status: 400 };
  }

  if (!runtime.ready) {
    return {
      ok: false,
      error: runtime.error || "Payment provider configuration is invalid or disabled.",
      status: 503,
    };
  }

  if (runtime.provider === "mock") {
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

  if (runtime.provider === "youpi_pg") {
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
        environment: runtime.environment,
        test: runtime.environment === "sandbox",
        utr: null,
        submitted_utr: null,
        payment_url: youpiRes.data.checkoutUrl,
        paid_at: null,
        expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      },
    };
  }

  if (runtime.provider === "direct_upi") {
    return {
      ok: true,
      data: {
        order_id: `DIRECT-${params.clientOrderId}`,
        client_order_id: params.clientOrderId,
        amount: amountInr,
        currency: "INR",
        status: "pending",
        verified_by: null,
        environment: runtime.environment,
        test: runtime.environment === "sandbox",
        utr: null,
        submitted_utr: null,
        payment_url: `/admissions/payment/${encodeURIComponent(params.clientOrderId)}`,
        paid_at: null,
        expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      },
    };
  }

  const cfg = getGatewayConfig();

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
  const runtime = resolveActivePaymentRuntime();
  if (runtime.provider === "youpi_pg") {
    return checkYoupiHealth();
  }
  if (runtime.provider === "mock") {
    return {
      healthStatus: "SANDBOX_ONLY",
      latencyMs: 1,
      errorSummary: "Mock sandbox adapter active.",
    };
  }
  if (runtime.provider === "direct_upi") {
    if (!runtime.ready) {
      return {
        healthStatus: "CONFIG_MISSING",
        latencyMs: null,
        errorSummary: runtime.error || "Direct UPI configuration is incomplete.",
      };
    }
    return {
      healthStatus: runtime.environment === "live" ? "OPERATIONAL" : "SANDBOX_ONLY",
      latencyMs: 0,
      errorSummary:
        runtime.environment === "live"
          ? "Direct UPI Dynamic QR active (manual bank UTR reconciliation)."
          : "Direct UPI Dynamic QR in sandbox mode.",
    };
  }

  const cfg = getGatewayConfig();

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
