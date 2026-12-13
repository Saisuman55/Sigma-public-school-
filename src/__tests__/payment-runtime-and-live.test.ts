import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createGatewayOrder,
  resolveActivePaymentRuntime,
} from "@/lib/payments/upi-gateway";

vi.mock("server-only", () => ({}));

describe("resolveActivePaymentRuntime & live safety locks", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  function clearPaymentEnv() {
    delete process.env.UPI_GATEWAY_MODE;
    delete process.env.UPI_GATEWAY_BASE_URL;
    delete process.env.UPI_GATEWAY_API_KEY;
    delete process.env.UPI_GATEWAY_API_SECRET;
    delete process.env.UPI_GATEWAY_ENV;
    delete process.env.UPI_GATEWAY_LIVE_ENABLED;
    delete process.env.YOUPI_API_URL;
    delete process.env.YOUPI_ENV;
    delete process.env.YOUPI_LIVE_ENABLED;
    delete process.env.YOUPI_WEBHOOK_SECRET;
    delete process.env.DIRECT_UPI_VPA;
    delete process.env.DIRECT_UPI_ENV;
    delete process.env.PAYMENT_REQUIRE_MANUAL_REVIEW;
  }

  it("enforces provider precedence: YouPI-PG > UPI Gateway > Direct UPI", () => {
    clearPaymentEnv();
    process.env.DIRECT_UPI_VPA = "school@bank";
    process.env.UPI_GATEWAY_BASE_URL = "https://gw.example.com";
    process.env.UPI_GATEWAY_API_KEY = "k";
    process.env.UPI_GATEWAY_API_SECRET = "s";
    process.env.YOUPI_API_URL = "https://youpi.example.com";

    const r1 = resolveActivePaymentRuntime();
    expect(r1.provider).toBe("youpi_pg");
    expect(r1.ready).toBe(true);

    delete process.env.YOUPI_API_URL;
    const r2 = resolveActivePaymentRuntime();
    expect(r2.provider).toBe("upi_gateway");
    expect(r2.ready).toBe(true);

    delete process.env.UPI_GATEWAY_BASE_URL;
    const r3 = resolveActivePaymentRuntime();
    expect(r3.provider).toBe("direct_upi");
    expect(r3.ready).toBe(true);
  });

  it("resolves Direct UPI live mode only when DIRECT_UPI_ENV=live AND UPI_GATEWAY_LIVE_ENABLED=true", () => {
    clearPaymentEnv();
    process.env.DIRECT_UPI_VPA = "school@bank";
    process.env.DIRECT_UPI_ENV = "live";

    const locked = resolveActivePaymentRuntime();
    expect(locked.provider).toBe("direct_upi");
    expect(locked.environment).toBe("live");
    expect(locked.ready).toBe(false);

    process.env.UPI_GATEWAY_LIVE_ENABLED = "true";
    const ready = resolveActivePaymentRuntime();
    expect(ready.provider).toBe("direct_upi");
    expect(ready.environment).toBe("live");
    expect(ready.liveEnabled).toBe(true);
    expect(ready.ready).toBe(true);
  });

  it("resolves YouPI-PG live mode only when YOUPI_ENV=live AND YOUPI_LIVE_ENABLED=true", () => {
    clearPaymentEnv();
    process.env.YOUPI_API_URL = "https://youpi.example.com";
    process.env.YOUPI_ENV = "live";

    const locked = resolveActivePaymentRuntime();
    expect(locked.provider).toBe("youpi_pg");
    expect(locked.environment).toBe("live");
    expect(locked.ready).toBe(false);

    process.env.YOUPI_LIVE_ENABLED = "true";
    const ready = resolveActivePaymentRuntime();
    expect(ready.provider).toBe("youpi_pg");
    expect(ready.environment).toBe("live");
    expect(ready.liveEnabled).toBe(true);
    expect(ready.ready).toBe(true);
  });

  it("fails closed with 503 when live mode is locked or VPA is invalid", async () => {
    clearPaymentEnv();
    process.env.DIRECT_UPI_VPA = "school@bank";
    process.env.DIRECT_UPI_ENV = "live";

    const resLocked = await createGatewayOrder({
      amountPaise: 10000,
      clientOrderId: "SPS-ADM-PAY-1234567890AB",
      redirectUrl: "https://sigmaschoolkhordha.com/admissions/payment/return",
    });
    expect(resLocked.ok).toBe(false);
    if (!resLocked.ok) {
      expect(resLocked.status).toBe(503);
    }

    process.env.DIRECT_UPI_VPA = "invalid-vpa";
    process.env.UPI_GATEWAY_LIVE_ENABLED = "true";
    const resInvalid = await createGatewayOrder({
      amountPaise: 10000,
      clientOrderId: "SPS-ADM-PAY-1234567890AB",
      redirectUrl: "https://sigmaschoolkhordha.com/admissions/payment/return",
    });
    expect(resInvalid.ok).toBe(false);
    if (!resInvalid.ok) {
      expect(resInvalid.status).toBe(503);
    }
  });

  it("does NOT silently fall back to Direct UPI when YouPI-PG fails", async () => {
    clearPaymentEnv();
    process.env.DIRECT_UPI_VPA = "school@bank";
    process.env.YOUPI_API_URL = "https://youpi.example.com";
    process.env.YOUPI_ENV = "live";
    process.env.YOUPI_LIVE_ENABLED = "true";

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 502,
        json: async () => ({ message: "YouPI-PG upstream error" }),
      })
    );

    const res = await createGatewayOrder({
      amountPaise: 10000,
      clientOrderId: "SPS-ADM-PAY-1234567890AB",
      redirectUrl: "https://sigmaschoolkhordha.com/admissions/payment/return",
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain("YouPI-PG upstream error");
    }
  });
});
