import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

const mockRequireStrictPaymentApi = vi.fn();

vi.mock("@/lib/payments/admin-auth", () => ({
  PAYMENT_ADMIN_ROLES: ["SUPER_ADMIN", "SCHOOL_ADMIN"],
  PAYMENT_VIEW_ROLES: ["SUPER_ADMIN", "SCHOOL_ADMIN", "ADMISSION_OFFICER"],
  requireStrictPaymentApi: (...args: unknown[]) =>
    mockRequireStrictPaymentApi(...args),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createServiceRoleClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: { id: "550e8400-e29b-41d4-a716-446655440000" },
            }),
          }),
        }),
      }),
    }),
  }),
}));

describe("Admission verification & decision RBAC workflows", () => {
  it("prevents ADMISSION_OFFICER from recording final admission decision", async () => {
    mockRequireStrictPaymentApi.mockResolvedValue({
      ok: true,
      auth: { userId: "officer-1", role: "ADMISSION_OFFICER" },
    });

    const { POST } = await import(
      "@/app/api/admin/admissions/[id]/decision/route"
    );
    const req = new NextRequest(
      "http://localhost:3000/api/admin/admissions/app-1/decision",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admissionDecision: "approved",
          admissionDecisionNotes: "Attempting unauthorized approval",
        }),
      }
    );
    const res = await POST(req, { params: Promise.resolve({ id: "app-1" }) });
    expect(res.status).toBe(403);
  });

  it("validates independent copy review vs physical verification payloads", async () => {
    mockRequireStrictPaymentApi.mockResolvedValue({
      ok: true,
      auth: { userId: "admin-1", role: "SCHOOL_ADMIN" },
    });

    const { POST } = await import(
      "@/app/api/admin/admissions/[id]/verify-document/route"
    );
    const req = new NextRequest(
      "http://localhost:3000/api/admin/admissions/app-1/verify-document",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: "550e8400-e29b-41d4-a716-446655440000",
          mode: "ORIGINAL_VERIFICATION",
        }),
      }
    );
    const res = await POST(req, { params: Promise.resolve({ id: "app-1" }) });
    expect(res.status).toBe(400);
  });

  it("requires mandatory audit note when recording refund or duplicate debit", async () => {
    mockRequireStrictPaymentApi.mockResolvedValue({
      ok: true,
      auth: { userId: "admin-1", role: "SCHOOL_ADMIN" },
    });

    const { POST } = await import("@/app/api/admin/payments/refund/route");
    const req = new NextRequest("http://localhost:3000/api/admin/payments/refund", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        paymentOrderId: "550e8400-e29b-41d4-a716-446655440000",
        refundStatus: "approved",
        refundNotes: "no",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
