import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

const mockOrderMaybeSingle = vi.fn();
const mockOutboxMaybeSingle = vi.fn();
const mockDraftMaybeSingle = vi.fn();
const mockDuplicateUtrLimit = vi.fn();
const mockOrderUpdateEq = vi.fn();

vi.mock("@/lib/rate-limit", () => ({
  checkEnquiryRateLimit: async () => ({ allowed: true, unavailable: false }),
}));

vi.mock("@/lib/payments/payment-service", () => ({
  createPaymentAlert: vi.fn(async () => undefined),
  recordPaymentAudit: vi.fn(async () => undefined),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createServiceRoleClient: () => ({
    from: (table: string) => {
      if (table === "admission_payment_orders") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: mockOrderMaybeSingle,
              neq: () => ({ limit: mockDuplicateUtrLimit }),
            }),
          }),
          update: () => ({ eq: mockOrderUpdateEq }),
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
        };
      }
      if (table === "payment_audit_logs") {
        return {
          select: () => ({
            eq: () => ({ order: async () => ({ data: [] }) }),
          }),
        };
      }
      return {};
    },
  }),
}));

describe("Dynamic UPI QR URI & UTR submission safety", () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...origEnv };
    process.env.DIRECT_UPI_VPA = "school-test@upi";
    process.env.DIRECT_UPI_PAYEE_NAME = "Sigma Public School";
    mockOutboxMaybeSingle.mockResolvedValue({ data: null });
    mockDraftMaybeSingle.mockResolvedValue({ data: null });
    mockDuplicateUtrLimit.mockResolvedValue({ data: [] });
    mockOrderUpdateEq.mockResolvedValue({ error: null });
  });

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it("returns server-constructed upi://pay URI bound to order amount & reference", async () => {
    mockOrderMaybeSingle.mockResolvedValue({
      data: {
        id: "ord-1",
        payment_reference: "SPS-ADM-PAY-123456ABCDEF",
        gateway_order_id: "DIRECT-SPS-ADM-PAY-123456ABCDEF",
        utr_reference: null,
        academic_session: "2027-28",
        applying_class: "Class I",
        amount_paise: 10000,
        currency: "INR",
        payment_environment: "sandbox",
        payment_status: "pending",
        verification_type: "PENDING",
        expires_at: null,
        paid_at: null,
        verified_at: null,
        admission_application_id: null,
      },
      error: null,
    });

    const { signCheckoutReference, CHECKOUT_REF_COOKIE_NAME } = await import(
      "@/lib/payments/access-token"
    );
    const { GET } = await import(
      "@/app/api/admissions/payments/[reference]/route"
    );
    const signedCookie = signCheckoutReference("SPS-ADM-PAY-123456ABCDEF");
    const req = new NextRequest(
      "http://localhost:3000/api/admissions/payments/SPS-ADM-PAY-123456ABCDEF",
      {
        headers: {
          cookie: `${CHECKOUT_REF_COOKIE_NAME}=${signedCookie}`,
        },
      }
    );
    const res = await GET(req, {
      params: Promise.resolve({ reference: "SPS-ADM-PAY-123456ABCDEF" }),
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      isDirectUpi: boolean;
      directUpi: { vpa: string; upiIntentUrl: string };
    };
    expect(json.isDirectUpi).toBe(true);
    expect(json.directUpi.vpa).toBe("school-test@upi");
    expect(json.directUpi.upiIntentUrl).toContain("pa=school-test%40upi");
    expect(json.directUpi.upiIntentUrl).toContain("cu=INR");
    // Personal P2P UPI omits am= and tn= to prevent NPCI P2P security declines
    expect(json.directUpi.upiIntentUrl).not.toContain("am=100.00");

    // When DIRECT_UPI_IS_MERCHANT=true, amount & reference are included
    process.env.DIRECT_UPI_IS_MERCHANT = "true";
    const merchantRes = await GET(req, {
      params: Promise.resolve({ reference: "SPS-ADM-PAY-123456ABCDEF" }),
    });
    const merchantJson = (await merchantRes.json()) as {
      directUpi: { upiIntentUrl: string };
    };
    expect(merchantJson.directUpi.upiIntentUrl).toContain("am=100.00");
    expect(merchantJson.directUpi.upiIntentUrl).toContain("tn=SPS-ADM-PAY-123456ABCDEF");
    delete process.env.DIRECT_UPI_IS_MERCHANT;
  });

  it("marks UTR submission as manual_verification_required (never paid) and blocks duplicate UTRs", async () => {
    mockOrderMaybeSingle.mockResolvedValue({
      data: {
        id: "ord-1",
        payment_reference: "SPS-ADM-PAY-123456ABCDEF",
        payment_status: "pending",
        utr_reference: null,
      },
    });
    mockDuplicateUtrLimit.mockResolvedValueOnce({ data: [{ id: "ord-other" }] });

    const { POST } = await import(
      "@/app/api/admissions/payments/[reference]/submit-utr/route"
    );
    const dupReq = new NextRequest(
      "http://localhost:3000/api/admissions/payments/SPS-ADM-PAY-123456ABCDEF/submit-utr",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
        body: JSON.stringify({ utr_reference: "434812345678" }),
      }
    );
    const dupRes = await POST(dupReq, {
      params: Promise.resolve({ reference: "SPS-ADM-PAY-123456ABCDEF" }),
    });
    expect(dupRes.status).toBe(409);

    mockDuplicateUtrLimit.mockResolvedValueOnce({ data: [] });
    const okReq = new NextRequest(
      "http://localhost:3000/api/admissions/payments/SPS-ADM-PAY-123456ABCDEF/submit-utr",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
        body: JSON.stringify({ utr_reference: "434812345678" }),
      }
    );
    const okRes = await POST(okReq, {
      params: Promise.resolve({ reference: "SPS-ADM-PAY-123456ABCDEF" }),
    });
    expect(okRes.status).toBe(200);
    const okJson = (await okRes.json()) as { status: string };
    expect(okJson.status).toBe("manual_verification_required");
  });
});
