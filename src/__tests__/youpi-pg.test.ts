import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createYoupiPaymentSession,
  getYoupiPaymentStatus,
  verifyYoupiWebhookSignature,
} from "@/lib/payments/youpi-pg";

vi.mock("server-only", () => ({}));

describe("YouPI-PG webhook signature verification", () => {
  const secret = "test_youpi_webhook_secret_12345";
  const rawBody = JSON.stringify({
    event: "RECONCILED",
    paymentId: "c7942127-14e3-469a-9e4a-9359a16f903a",
    orderId: "SPS-ADM-PAY-123456ABCDEF",
    amount: "100.00",
    amountPaise: 10000,
  });

  it("accepts valid sha256= HMAC-SHA256 signature", () => {
    const hex = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
    const res = verifyYoupiWebhookSignature({
      rawBody,
      signatureHeader: `sha256=${hex}`,
      secret,
    });
    expect(res).toEqual({ ok: true });
  });

  it("rejects tampered payload", () => {
    const hex = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
    const res = verifyYoupiWebhookSignature({
      rawBody: rawBody.replace("10000", "100"),
      signatureHeader: `sha256=${hex}`,
      secret,
    });
    expect(res).toEqual({ ok: false, reason: "INVALID_SIGNATURE" });
  });

  it("rejects missing secret or malformed header", () => {
    expect(
      verifyYoupiWebhookSignature({
        rawBody,
        signatureHeader: "sha256=abc",
        secret: "",
      })
    ).toEqual({ ok: false, reason: "MISSING_SECRET" });

    expect(
      verifyYoupiWebhookSignature({
        rawBody,
        signatureHeader: "not-hex",
        secret,
      })
    ).toEqual({ ok: false, reason: "MALFORMED" });
  });
});

describe("YouPI-PG REST client", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it("creates a payment session and validates checkoutUrl origin", async () => {
    process.env.YOUPI_API_URL = "https://pay.sigmaschoolkhordha.com";
    process.env.YOUPI_MERCHANT_ID = "00000000-0000-0000-0000-000000000001";
    process.env.YOUPI_MERCHANT_API_KEY = "test_api_key";

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        paymentId: "pay-uuid-1",
        orderId: "SPS-ADM-PAY-123456ABCDEF",
        amount: "100.00",
        status: "INITIATED",
        checkoutUrl: "https://pay.sigmaschoolkhordha.com/checkout/pay-uuid-1",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await createYoupiPaymentSession({
      orderId: "SPS-ADM-PAY-123456ABCDEF",
      amountPaise: 10000,
      returnUrl: "https://sigma-public-school.vercel.app/admissions/payment/return?ref=SPS-ADM-PAY-123456ABCDEF",
      idempotencyKey: "SPS-ADM-PAY-123456ABCDEF",
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.paymentId).toBe("pay-uuid-1");
      expect(res.data.checkoutUrl).toBe(
        "https://pay.sigmaschoolkhordha.com/checkout/pay-uuid-1"
      );
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rejects untrusted checkoutUrl from a different origin", async () => {
    process.env.YOUPI_API_URL = "https://pay.sigmaschoolkhordha.com";

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => ({
          paymentId: "pay-uuid-2",
          orderId: "SPS-ADM-PAY-123456ABCDEF",
          amount: "100.00",
          status: "INITIATED",
          checkoutUrl: "https://evil.example.com/phish",
        }),
      })
    );

    const res = await createYoupiPaymentSession({
      orderId: "SPS-ADM-PAY-123456ABCDEF",
      amountPaise: 10000,
      returnUrl: "https://sigma-public-school.vercel.app/admissions/payment/return",
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain("untrusted checkout URL");
    }
  });

  it("queries payment status from GET /api/v1/payments/{id}", async () => {
    process.env.YOUPI_API_URL = "https://pay.sigmaschoolkhordha.com";

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          paymentId: "pay-uuid-1",
          orderId: "SPS-ADM-PAY-123456ABCDEF",
          amount: "100.00",
          status: "SUCCESS",
          verificationLevel: 2,
          method: "UPI",
        }),
      })
    );

    const res = await getYoupiPaymentStatus("pay-uuid-1");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.status).toBe("SUCCESS");
      expect(res.data.verificationLevel).toBe(2);
    }
  });
});
