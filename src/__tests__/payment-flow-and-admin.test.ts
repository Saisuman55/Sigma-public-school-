import { describe, expect, it, vi } from "vitest";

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
});
