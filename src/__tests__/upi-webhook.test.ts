import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  parseUpiSignatureHeader,
  verifyUpiWebhookSignature,
} from "@/lib/payments/verify-upi-webhook";

function signPayload(secret: string, timestamp: number, rawBody: string): string {
  const sig = createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest("hex");
  return `t=${timestamp},v1=${sig}`;
}

describe("UPI Gateway webhook signature verification", () => {
  const secret = "whsec_test_sandbox_secret_key_123456";
  const rawBody = JSON.stringify({
    event: "payment.paid",
    data: { order_id: "ORD-1", client_order_id: "SPS-PAY-2027-0001", amount: 100 },
  });

  it("verifies valid X-Signature header within tolerance", () => {
    const now = 1_800_000_000;
    const header = signPayload(secret, now - 10, rawBody);
    const result = verifyUpiWebhookSignature({
      rawBody,
      signatureHeader: header,
      secret,
      nowSeconds: now,
    });
    expect(result).toEqual({ ok: true, timestamp: now - 10 });
  });

  it("rejects tampered raw body with INVALID_SIGNATURE", () => {
    const now = 1_800_000_000;
    const header = signPayload(secret, now, rawBody);
    const result = verifyUpiWebhookSignature({
      rawBody: rawBody.replace("100", "1"),
      signatureHeader: header,
      secret,
      nowSeconds: now,
    });
    expect(result).toEqual({ ok: false, reason: "INVALID_SIGNATURE" });
  });

  it("rejects expired timestamp (> 300s old)", () => {
    const now = 1_800_000_000;
    const header = signPayload(secret, now - 301, rawBody);
    const result = verifyUpiWebhookSignature({
      rawBody,
      signatureHeader: header,
      secret,
      nowSeconds: now,
    });
    expect(result).toEqual({ ok: false, reason: "EXPIRED_TIMESTAMP" });
  });

  it("rejects malformed or missing X-Signature headers", () => {
    expect(parseUpiSignatureHeader(null)).toBeNull();
    expect(parseUpiSignatureHeader("t=abc,v1=123")).toBeNull();
    expect(parseUpiSignatureHeader("t=1700000000,v1=short")).toBeNull();
    expect(
      verifyUpiWebhookSignature({
        rawBody,
        signatureHeader: "bad-header",
        secret,
      })
    ).toEqual({ ok: false, reason: "MALFORMED" });
  });

  it("rejects when secret is missing", () => {
    const now = 1_800_000_000;
    const header = signPayload(secret, now, rawBody);
    expect(
      verifyUpiWebhookSignature({
        rawBody,
        signatureHeader: header,
        secret: "",
        nowSeconds: now,
      })
    ).toEqual({ ok: false, reason: "MISSING_SECRET" });
  });
});
