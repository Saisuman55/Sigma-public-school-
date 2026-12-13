import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

const mockProcessOutbox = vi.fn();

vi.mock("@/lib/email-outbox", () => ({
  processEmailOutboxBatch: (...args: unknown[]) => mockProcessOutbox(...args),
}));

vi.mock("@/lib/data", () => ({
  getSchoolSettings: async () => ({
    admissions_open: true,
    active_academic_session: "2027-28",
  }),
}));

vi.mock("@/lib/rate-limit", () => ({
  checkEnquiryRateLimit: async () => ({ allowed: true, unavailable: false }),
  extractTrustedClientIp: () => "127.0.0.1",
}));

vi.mock("@/lib/turnstile", () => ({
  verifyTurnstileToken: async () => ({ ok: true }),
}));

const mockOtpOrdersLimit = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({
  createServiceRoleClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            in: () => ({
              limit: mockOtpOrdersLimit,
            }),
          }),
        }),
      }),
    }),
  }),
}));

import {
  activateFormEntitlementAndQueueEmail,
  buildPaymentConfirmedEmailContent,
  hashEmailOtp,
  verifyEmailOtpHash,
} from "@/lib/payments/entitlement-service";

describe("Payment confirmation email, OTP verification & permanent entitlement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProcessOutbox.mockResolvedValue({ ok: true, claimed: 1, sentCount: 1 });
  });

  it("builds payment confirmation email with exact subject, ₹100 details, disclaimer & zero URL token", () => {
    const email = buildPaymentConfirmedEmailContent({
      academicSession: "2027-28",
      amountPaise: 10000,
      paymentReference: "SPS-ADM-PAY-AABBCCDDEEFF",
      verifiedAtIso: "2026-12-13T12:00:00.000Z",
      parentEmail: "parent@example.com",
      siteUrl: "https://sigmaschoolkhordha.com",
    });

    expect(email.subject).toBe(
      "Sigma Public School – Admission Form Payment Successful (₹100)"
    );
    expect(email.textBody).toContain("SPS-ADM-PAY-AABBCCDDEEFF");
    expect(email.textBody).toContain("₹100");
    expect(email.textBody).toContain("parent@example.com");
    expect(email.textBody).toContain("does not guarantee admission");
    expect(email.textBody).toContain("https://sigmaschoolkhordha.com/admissions/apply");
    expect(email.textBody).not.toContain("token=");
  });

  it("hashes and verifies 6-digit email OTPs with constant-time comparison", () => {
    const hash = hashEmailOtp("parent@example.com", "482910");
    expect(hash).toHaveLength(64);
    expect(verifyEmailOtpHash("parent@example.com", "482910", hash)).toBe(true);
    expect(verifyEmailOtpHash("parent@example.com", "000000", hash)).toBe(false);
    expect(verifyEmailOtpHash("parent@example.com", "abc", hash)).toBe(false);
  });

  it("keeps entitlement active even if email delivery throws, and skips duplicate outbox insert", async () => {
    mockProcessOutbox.mockRejectedValue(new Error("SMTP temporarily down"));
    const outboxInsert = vi.fn(async () => ({ error: null }));
    const entitlementUpsert = vi.fn(async () => ({ error: null }));

    const fakeSupabase = {
      from: (table: string) => {
        if (table === "admission_form_drafts") {
          return {
            upsert: () => ({
              select: () => ({ maybeSingle: async () => ({ data: { id: "draft-1" } }) }),
            }),
          };
        }
        if (table === "admission_form_entitlements") {
          return { upsert: entitlementUpsert };
        }
        if (table === "email_outbox") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  maybeSingle: async () => ({ data: null }),
                }),
              }),
            }),
            insert: outboxInsert,
          };
        }
        return {};
      },
    };

    await expect(
      activateFormEntitlementAndQueueEmail(
        fakeSupabase as never,
        {
          id: "order-1",
          payment_reference: "SPS-ADM-PAY-112233445566",
          academic_session: "2027-28",
          applying_class: "Class I",
          amount_paise: 10000,
          parent_email: "parent@example.com",
        },
        "2026-12-13T12:00:00.000Z"
      )
    ).resolves.toBeUndefined();

    expect(entitlementUpsert).toHaveBeenCalled();
    expect(outboxInsert).toHaveBeenCalledTimes(1);
  });

  it("returns generic 200 on OTP request when email has no purchase (no enumeration)", async () => {
    mockOtpOrdersLimit.mockResolvedValue({ data: [] });
    const { POST } = await import(
      "@/app/api/admissions/session/otp/request/route"
    );
    const req = new NextRequest(
      "http://localhost:3000/api/admissions/session/otp/request",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
        body: JSON.stringify({
          email: "unknown@example.com",
          purpose: "CHECK_EXISTING_PURCHASE",
        }),
      }
    );
    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok?: boolean };
    expect(json.ok).toBe(true);
  });
});
