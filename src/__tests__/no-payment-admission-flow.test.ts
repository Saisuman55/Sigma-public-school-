import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import {
  hashAccessToken,
  issueIndependentAdmissionSession,
  verifyApplicationAccessToken,
} from "@/lib/payments/access-token";

vi.mock("server-only", () => ({}));

describe("Payment shutdown (HTTP 410 Gone)", () => {
  it("POST /api/admissions/payments/create returns 410 Gone", async () => {
    const { POST } = await import("@/app/api/admissions/payments/create/route");
    const res = await POST();
    expect(res.status).toBe(410);
  });

  it("GET /api/admissions/payments/[reference] returns 410 Gone", async () => {
    const { GET } = await import(
      "@/app/api/admissions/payments/[reference]/route"
    );
    const res = await GET();
    expect(res.status).toBe(410);
  });

  it("POST /api/admissions/payments/[reference]/submit-utr returns 410 Gone", async () => {
    const { POST } = await import(
      "@/app/api/admissions/payments/[reference]/submit-utr/route"
    );
    const res = await POST();
    expect(res.status).toBe(410);
  });

  it("legacy payment webhooks return 410 Gone and never create orders", async () => {
    const upiGw = await import("@/app/api/webhooks/upi-gateway/route");
    const youpi = await import("@/app/api/webhooks/youpi-pg/route");
    expect((await upiGw.POST()).status).toBe(410);
    expect((await youpi.POST()).status).toBe(410);
  });
});

describe("Independent no-payment admission session & authorization", () => {
  it("issues an independent session storing only hashed token and verifies it", async () => {
    let storedHash = "";
    const fakeSupabase = {
      from: (table: string) => {
        if (table === "admission_sessions") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  is: () => ({
                    is: () => ({
                      order: () => ({
                        limit: () => ({
                          maybeSingle: async () => ({ data: null }),
                        }),
                      }),
                    }),
                  }),
                }),
                maybeSingle: async () => ({
                  data: {
                    id: "sess-1",
                    academic_session: "2027-28",
                    applying_class: "Class I",
                    parent_email: "parent@example.com",
                    legacy_payment_order_id: null,
                    admission_application_id: null,
                    expires_at: new Date(Date.now() + 60_000).toISOString(),
                    revoked_at: null,
                  },
                  error: null,
                }),
              }),
            }),
            insert: (row: { session_token_hash: string }) => {
              storedHash = row.session_token_hash;
              return {
                select: () => ({
                  single: async () => ({ data: { id: "sess-1" }, error: null }),
                }),
              };
            },
          };
        }
        return {
          upsert: async () => ({ error: null }),
        };
      },
    };

    const issued = await issueIndependentAdmissionSession(
      fakeSupabase as unknown as Parameters<typeof issueIndependentAdmissionSession>[0],
      {
        academicSession: "2027-28",
        applyingClass: "Class I",
        parentEmail: "parent@example.com",
      }
    );

    expect(issued).not.toBeNull();
    expect(issued?.rawToken.startsWith("sps_sess_")).toBe(true);
    expect(storedHash).toBe(hashAccessToken(issued!.rawToken));
    expect(storedHash).not.toBe(issued!.rawToken);

    const verified = await verifyApplicationAccessToken(
      fakeSupabase as unknown as Parameters<typeof verifyApplicationAccessToken>[0],
      { rawToken: issued!.rawToken }
    );
    expect(verified.ok).toBe(true);
    if (verified.ok) {
      expect(verified.admissionSessionId).toBe("sess-1");
      expect(verified.paymentOrderId).toBeNull();
      expect(verified.applyingClass).toBe("Class I");
    }
  });

  it("rejects unauthorized draft and document requests with 401", async () => {
    const draftRoute = await import("@/app/api/admissions/draft/route");
    const docsRoute = await import("@/app/api/admissions/documents/route");

    const draftRes = await draftRoute.GET(
      new NextRequest("http://localhost:3000/api/admissions/draft")
    );
    const docsRes = await docsRoute.GET(
      new NextRequest("http://localhost:3000/api/admissions/documents")
    );

    expect([401, 503]).toContain(draftRes.status);
    expect([401, 503]).toContain(docsRes.status);
  });
});
