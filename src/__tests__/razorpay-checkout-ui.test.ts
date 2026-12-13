import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CHECKOUT_REF_COOKIE_NAME,
  signCheckoutReference,
} from "@/lib/payments/access-token";
import { computeEnvironmentMetrics } from "@/lib/payments/payment-service";

const mockOrderMaybeSingle = vi.fn();
const mockOutboxMaybeSingle = vi.fn();
const mockDraftMaybeSingle = vi.fn();
const mockAuditOrder = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("@/lib/supabase/admin", () => ({
  createServiceRoleClient: () => ({
    from: (table: string) => {
      if (table === "admission_payment_orders") {
        return {
          select: () => ({
            eq: () => ({ maybeSingle: mockOrderMaybeSingle }),
          }),
        };
      }
      if (table === "email_outbox") {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({ maybeSingle: mockOutboxMaybeSingle }),
            }),
          }),
        };
      }
      if (table === "admission_form_drafts") {
        return {
          select: () => ({
            eq: () => ({ maybeSingle: mockDraftMaybeSingle }),
          }),
          upsert: async () => ({ error: null }),
        };
      }
      if (table === "payment_audit_logs") {
        return {
          select: () => ({
            eq: () => ({ order: mockAuditOrder }),
          }),
        };
      }
      return {
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }),
        upsert: async () => ({ error: null }),
      };
    },
  }),
}));

describe("Checkout API authorization, receipt masking & event timeline", () => {
  const originalEnv = { ...process.env };

  const samplePaidOrder = {
    id: "ord-2",
    payment_reference: "SPS-ADM-PAY-AABBCCDDEEFF",
    gateway_provider: "direct_upi",
    gateway_order_id: "DIRECT-SPS-ADM-PAY-AABBCCDDEEFF",
    payment_method: "direct_upi",
    utr_reference: "434812345678",
    academic_session: "2027-28",
    applying_class: "Class I",
    amount_paise: 10000,
    currency: "INR",
    payment_environment: "live",
    payment_status: "paid",
    verification_type: "MANUAL_BANK_VERIFIED",
    expires_at: null,
    created_at: "2026-12-13T10:00:00.000Z",
    paid_at: "2026-12-13T10:05:00.000Z",
    verified_at: "2026-12-13T10:06:00.000Z",
    admission_application_id: null,
    parent_email: "parent.name@example.com",
    parent_email_normalized: "parent.name@example.com",
  };

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.YOUPI_API_URL;
    process.env.DIRECT_UPI_VPA = "school@upi";
    mockOutboxMaybeSingle.mockResolvedValue({ data: { status: "SENT" } });
    mockDraftMaybeSingle.mockResolvedValue({
      data: {
        form_status: "form_purchased",
        created_at: "2026-12-13T10:06:05.000Z",
      },
    });
    mockAuditOrder.mockResolvedValue({
      data: [
        { action: "PAYMENT_INTENT_CREATED", created_at: "2026-12-13T10:00:00.000Z" },
        { action: "GATEWAY_ORDER_CREATED", created_at: "2026-12-13T10:00:01.000Z" },
        { action: "PARENT_UTR_SUBMITTED", created_at: "2026-12-13T10:03:00.000Z" },
      ],
    });
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.clearAllMocks();
  });

  it("denies unauthorized requests with 401 and discloses zero parent details", async () => {
    mockOrderMaybeSingle.mockResolvedValue({ data: samplePaidOrder, error: null });

    const { GET } = await import(
      "@/app/api/admissions/payments/[reference]/route"
    );
    const req = new NextRequest(
      "http://localhost:3000/api/admissions/payments/SPS-ADM-PAY-AABBCCDDEEFF"
    );
    const res = await GET(req, {
      params: Promise.resolve({ reference: "SPS-ADM-PAY-AABBCCDDEEFF" }),
    });

    expect(res.status).toBe(401);
    const text = await res.text();
    expect(text).not.toContain("parent.name@example.com");
    expect(text).not.toContain("pa***@example.com");
    expect(text).not.toContain("434812345678");
  });

  it("returns masked email, 6-step real-timestamp timeline, and zero duplicates on refresh", async () => {
    mockOrderMaybeSingle.mockResolvedValue({ data: samplePaidOrder, error: null });

    const { GET } = await import(
      "@/app/api/admissions/payments/[reference]/route"
    );
    const signedCookie = signCheckoutReference("SPS-ADM-PAY-AABBCCDDEEFF");
    const makeReq = () =>
      new NextRequest(
        "http://localhost:3000/api/admissions/payments/SPS-ADM-PAY-AABBCCDDEEFF",
        {
          headers: { cookie: `${CHECKOUT_REF_COOKIE_NAME}=${signedCookie}` },
        }
      );

    const res1 = await GET(makeReq(), {
      params: Promise.resolve({ reference: "SPS-ADM-PAY-AABBCCDDEEFF" }),
    });
    const res2 = await GET(makeReq(), {
      params: Promise.resolve({ reference: "SPS-ADM-PAY-AABBCCDDEEFF" }),
    });

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);

    const json1 = (await res1.json()) as {
      maskedParentEmail: string | null;
      gatewayProvider: string;
      paymentMethod: string;
      verificationType: string;
      timeline: Array<{ key: string; completed: boolean; timestamp: string | null }>;
    };
    const json2 = (await res2.json()) as typeof json1;

    expect(json1.maskedParentEmail).toBe("pa***@example.com");
    expect(JSON.stringify(json1)).not.toContain("parent.name@example.com");
    expect(json1.gatewayProvider).toBe("direct_upi");
    expect(json1.verificationType).toBe("MANUAL_BANK_VERIFIED");
    expect(json1.timeline).toHaveLength(6);
    expect(json1.timeline[3].timestamp).toBe("2026-12-13T10:03:00.000Z");
    expect(json1.timeline[4].timestamp).toBe("2026-12-13T10:06:00.000Z");
    expect(json1.timeline[5].timestamp).toBe("2026-12-13T10:06:05.000Z");
    expect(json2.timeline).toEqual(json1.timeline);
  });
});

describe("Admin financial integrity (LIVE vs SANDBOX & integer paise)", () => {
  it("excludes pending, under-review, failed, and sandbox orders from LIVE revenue", () => {
    const orders = [
      { payment_environment: "live" as const, payment_status: "paid" as const, amount_paise: 10000 },
      { payment_environment: "live" as const, payment_status: "paid" as const, amount_paise: 10000 },
      { payment_environment: "live" as const, payment_status: "pending" as const, amount_paise: 10000 },
      { payment_environment: "live" as const, payment_status: "under_review" as const, amount_paise: 10000 },
      { payment_environment: "live" as const, payment_status: "manual_verification_required" as const, amount_paise: 10000 },
      { payment_environment: "live" as const, payment_status: "failed" as const, amount_paise: 10000 },
      { payment_environment: "sandbox" as const, payment_status: "paid" as const, amount_paise: 50000 },
    ];

    const liveMetrics = computeEnvironmentMetrics(orders, "live");
    expect(liveMetrics.totalAttempts).toBe(6);
    expect(liveMetrics.verifiedCount).toBe(2);
    expect(liveMetrics.collectedPaise).toBe(20000);
    expect(liveMetrics.pendingCount).toBe(1);
    expect(liveMetrics.underReviewCount).toBe(2);
    expect(liveMetrics.failedCount).toBe(1);

    const sandboxMetrics = computeEnvironmentMetrics(orders, "sandbox");
    expect(sandboxMetrics.totalAttempts).toBe(1);
    expect(sandboxMetrics.verifiedCount).toBe(1);
    expect(sandboxMetrics.collectedPaise).toBe(50000);
  });
});
