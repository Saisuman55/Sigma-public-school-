import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

import { hashAccessToken } from "@/lib/payments/access-token";
import {
  canTransitionPaymentStatus,
  resolveAuthoritativePaymentState,
} from "@/lib/payments/payment-service";

const mockRequireStrictPaymentApi = vi.fn();

vi.mock("@/lib/payments/admin-auth", () => ({
  PAYMENT_ADMIN_ROLES: ["SUPER_ADMIN", "SCHOOL_ADMIN"],
  PAYMENT_VIEW_ROLES: ["SUPER_ADMIN", "SCHOOL_ADMIN", "ADMISSION_OFFICER"],
  requireStrictPaymentApi: (...args: unknown[]) =>
    mockRequireStrictPaymentApi(...args),
}));

describe("Payment state machine, token hashing & reconciliation RBAC", () => {
  it("prevents stale events from reversing a paid order", () => {
    expect(canTransitionPaymentStatus("paid", "pending")).toBe(false);
    expect(canTransitionPaymentStatus("paid", "failed")).toBe(false);
    expect(canTransitionPaymentStatus("paid", "expired")).toBe(false);
    expect(canTransitionPaymentStatus("paid", "paid")).toBe(true);
    expect(canTransitionPaymentStatus("pending", "paid")).toBe(true);
    expect(canTransitionPaymentStatus("manual_verification_required", "paid")).toBe(true);
  });

  it("locks generic UPI claims behind manual verification when manualReviewRequired=true", () => {
    const generic = resolveAuthoritativePaymentState({
      gatewayStatus: "paid",
      verifiedBy: "generic_upi",
      manualReviewRequired: true,
    });
    expect(generic.status).toBe("manual_verification_required");
    expect(generic.verificationType).toBe("PENDING");

    const pg = resolveAuthoritativePaymentState({
      gatewayStatus: "paid",
      verifiedBy: "phonepe_pg",
      manualReviewRequired: true,
    });
    expect(pg.status).toBe("paid");
    expect(pg.verificationType).toBe("AUTOMATIC_PG");
  });

  it("hashes access tokens deterministically with SHA-256 (never plaintext)", () => {
    const hash1 = hashAccessToken("sample-token-abc");
    const hash2 = hashAccessToken("sample-token-abc");
    expect(hash1).toBe(hash2);
    expect(hash1).toHaveLength(64);
    expect(hash1).not.toContain("sample-token-abc");
  });

  it("rejects manual verification if all 5 bank-statement checks are not confirmed", async () => {
    mockRequireStrictPaymentApi.mockResolvedValue({
      ok: true,
      auth: { userId: "admin-1", role: "SCHOOL_ADMIN" },
    });

    const { POST } = await import("@/app/api/admin/payments/reconcile/route");
    const req = new NextRequest("http://localhost:3000/api/admin/payments/reconcile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        paymentOrderId: "550e8400-e29b-41d4-a716-446655440000",
        decision: "VERIFY",
        reason: "Verified against SBI statement",
        bankConfirmedChecks: {
          amountMatches: true,
          recipientMatches: true,
          utrMatches: true,
          notDuplicate: true,
          settledInBank: false,
        },
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
