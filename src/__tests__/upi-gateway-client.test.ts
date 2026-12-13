import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  assertGatewayReady,
  createGatewayOrder,
  getGatewayConfig,
  getGatewayOrderStatus,
} from "@/lib/payments/upi-gateway";

describe("UPI Gateway client adapter", () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...origEnv };
    process.env.UPI_GATEWAY_ENV = "sandbox";
    process.env.UPI_GATEWAY_LIVE_ENABLED = "false";
    process.env.UPI_GATEWAY_MODE = "http";
    process.env.UPI_GATEWAY_BASE_URL = "https://sandbox-pay.example.com";
    process.env.UPI_GATEWAY_API_KEY = "test-key";
    process.env.UPI_GATEWAY_API_SECRET = "test-secret";
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it("blocks live collection when UPI_GATEWAY_LIVE_ENABLED is false", () => {
    process.env.UPI_GATEWAY_ENV = "live";
    process.env.UPI_GATEWAY_LIVE_ENABLED = "false";
    const cfg = getGatewayConfig();
    const ready = assertGatewayReady(cfg);
    expect(ready.ok).toBe(false);
  });

  it("rejects non-HTTPS gateway base URLs", () => {
    process.env.UPI_GATEWAY_BASE_URL = "http://insecure.example.com";
    const cfg = getGatewayConfig();
    const ready = assertGatewayReady(cfg);
    expect(ready.ok).toBe(false);
  });

  it("creates sandbox mock order without external HTTP call when UPI_GATEWAY_MODE=mock", async () => {
    process.env.UPI_GATEWAY_MODE = "mock";
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const res = await createGatewayOrder({
      amountPaise: 10000,
      clientOrderId: "SPS-PAY-2027-TEST01",
      redirectUrl: "https://sigmaschoolkhordha.com/admissions/payment/return",
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.amount).toBe(100);
      expect(res.data.environment).toBe("sandbox");
      expect(res.data.payment_url).toContain("/admissions/payment/SPS-PAY-2027-TEST01");
    }
  });

  it("sends amount in INR rupees (100, not 10000) and validates checkout URL origin", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            order_id: "ORD-123",
            client_order_id: "SPS-PAY-2027-TEST02",
            amount: 100,
            currency: "INR",
            status: "pending",
            verified_by: null,
            environment: "sandbox",
            test: true,
            utr: null,
            submitted_utr: null,
            payment_url: "https://sandbox-pay.example.com/pay/ORD-123",
            paid_at: null,
            expires_at: null,
          },
        }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      )
    );

    const res = await createGatewayOrder({
      amountPaise: 10000,
      clientOrderId: "SPS-PAY-2027-TEST02",
      redirectUrl: "https://sigmaschoolkhordha.com/admissions/payment/return",
    });

    expect(res.ok).toBe(true);
    const [, init] = fetchMock.mock.calls[0];
    const sentBody = JSON.parse(String(init?.body)) as { amount: number };
    expect(sentBody.amount).toBe(100);
    expect((init?.headers as Record<string, string>)["X-Api-Key"]).toBe("test-key");
  });

  it("rejects untrusted checkout URL origin from gateway response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            order_id: "ORD-999",
            client_order_id: "SPS-PAY-2027-TEST03",
            amount: 100,
            currency: "INR",
            status: "pending",
            verified_by: null,
            environment: "sandbox",
            test: true,
            utr: null,
            submitted_utr: null,
            payment_url: "https://evil-phishing.example/pay",
            paid_at: null,
            expires_at: null,
          },
        }),
        { status: 201 }
      )
    );

    const res = await createGatewayOrder({
      amountPaise: 10000,
      clientOrderId: "SPS-PAY-2027-TEST03",
      redirectUrl: "https://sigmaschoolkhordha.com/admissions/payment/return",
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain("untrusted");
    }
  });

  it("handles gateway timeout cleanly on status lookup", async () => {
    const err = new Error("Aborted");
    err.name = "TimeoutError";
    vi.spyOn(globalThis, "fetch").mockRejectedValue(err);

    const res = await getGatewayOrderStatus("ORD-TIMEOUT");
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(504);
    }
  });
});
