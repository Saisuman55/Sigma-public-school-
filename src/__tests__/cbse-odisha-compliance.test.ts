import { describe, expect, it, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    after: vi.fn(),
  };
});
import {
  admissionApplicationSchema,
  evaluateClassAgeEligibility,
} from "@/lib/validation/admission-application";

const mockRpc = vi.fn();
const mockFrom = vi.fn();
const mockCheckRateLimit = vi.fn();
const mockVerifyTurnstile = vi.fn();
const mockVerifyToken = vi.fn();
const mockConsumeToken = vi.fn();
const mockGetSettings = vi.fn();
const mockProcessOutbox = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  createServiceRoleClient: () => ({
    rpc: mockRpc,
    from: mockFrom,
  }),
}));

vi.mock("@/lib/rate-limit", () => ({
  checkEnquiryRateLimit: (...args: unknown[]) => mockCheckRateLimit(...args),
  extractTrustedClientIp: () => "127.0.0.1",
}));

vi.mock("@/lib/turnstile", () => ({
  verifyTurnstileToken: (...args: unknown[]) => mockVerifyTurnstile(...args),
}));

vi.mock("@/lib/payments/access-token", () => ({
  readFormAccessToken: () => "valid-session-token",
  verifyApplicationAccessToken: (...args: unknown[]) => mockVerifyToken(...args),
  consumeApplicationAccessToken: (...args: unknown[]) => mockConsumeToken(...args),
  clearFormAccessCookie: vi.fn(),
}));

vi.mock("@/lib/data", () => ({
  getSchoolSettings: (...args: unknown[]) => mockGetSettings(...args),
}));

vi.mock("@/lib/email-outbox", () => ({
  processEmailOutboxBatch: (...args: unknown[]) => mockProcessOutbox(...args),
}));

describe("CBSE & Odisha Admission Compliance Engine", () => {
  describe("evaluateClassAgeEligibility (Session 2027-28, Cutoff 1 Sept 2027)", () => {
    it.each([
      ["Nursery", "2024-06-01", "eligible"],
      ["LKG", "2023-06-01", "eligible"],
      ["UKG", "2022-06-01", "eligible"],
      ["Class I", "2021-06-01", "eligible"],
      ["Class V", "2017-06-01", "eligible"],
      ["Class VIII", "2014-06-01", "eligible"],
      ["Class IX", "2013-06-01", "eligible"],
      ["Class X", "2012-06-01", "eligible"],
    ] as const)(
      "marks %s with DOB %s as %s",
      (applyingClass, dateOfBirth, expected) => {
        const result = evaluateClassAgeEligibility({
          applyingClass,
          dateOfBirth,
          academicSession: "2027-28",
          cutoffMonth: 9,
          cutoffDay: 1,
        });
        expect(result.status).toBe(expected);
      }
    );

    it("flags borderline age (e.g., 5 yrs 6 mos for Class I) as requiring manual review", () => {
      const result = evaluateClassAgeEligibility({
        applyingClass: "Class I",
        dateOfBirth: "2022-03-01",
        academicSession: "2027-28",
        cutoffMonth: 9,
        cutoffDay: 1,
      });
      expect(result.status).toBe("borderline");
      expect(result.requiresManualReview).toBe(true);
    });

    it("hard-blocks obviously invalid class-age combinations (e.g., 2-year-old for Class V, 16-year-old for Nursery)", () => {
      const tooYoung = evaluateClassAgeEligibility({
        applyingClass: "Class V",
        dateOfBirth: "2025-05-01",
        academicSession: "2027-28",
      });
      expect(tooYoung.status).toBe("ineligible");

      const tooOld = evaluateClassAgeEligibility({
        applyingClass: "Nursery",
        dateOfBirth: "2011-01-01",
        academicSession: "2027-28",
      });
      expect(tooOld.status).toBe("ineligible");
    });

    it("uses the configured academic session start year dynamically", () => {
      const res2028 = evaluateClassAgeEligibility({
        applyingClass: "Class I",
        dateOfBirth: "2022-06-01",
        academicSession: "2028-29",
        cutoffMonth: 9,
        cutoffDay: 1,
      });
      expect(res2028.cutoffYear).toBe(2028);
      expect(res2028.status).toBe("eligible");
    });
  });

  describe("admissionApplicationSchema conditional & privacy rules", () => {
    const baseValid = {
      academic_session: "2027-28",
      applying_class: "LKG" as const,
      student_name: "Aarav Panda",
      date_of_birth: "2023-06-15",
      gender: "Male" as const,
      father_name: "Ramesh Panda",
      primary_mobile: "9439000001",
      address_line: "Plot 14, B.D.A. Colony",
      pin_code: "752055",
      cbse_declaration: true as const,
      dpdp_consent: true as const,
      parent_adult_confirmed: true as const,
    };

    it("allows Pre-Primary & Class I without previous school and with optional media consent defaulting to false", () => {
      const parsed = admissionApplicationSchema.safeParse(baseValid);
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.media_publicity_consent).toBe(false);
      }
    });

    it("requires guardian_relationship when guardian_name is provided", () => {
      const parsed = admissionApplicationSchema.safeParse({
        ...baseValid,
        father_name: "",
        guardian_name: "Suresh Mohanty",
        guardian_relationship: "",
      });
      expect(parsed.success).toBe(false);
    });

    it("requires Class IX registration number and Rule 7.3 reason for Class X", () => {
      const missingReg = admissionApplicationSchema.safeParse({
        ...baseValid,
        applying_class: "Class X",
        date_of_birth: "2012-06-15",
        previous_school: "DAV Public School",
        last_class_attended: "Class IX",
        tc_status: "Available Now",
        rule_7_3_transfer_reason: "Parent transferred to Khordha.",
        previous_board_reg_no: "",
      });
      expect(missingReg.success).toBe(false);

      const validClassX = admissionApplicationSchema.safeParse({
        ...baseValid,
        applying_class: "Class X",
        date_of_birth: "2012-06-15",
        previous_school: "DAV Public School",
        last_class_attended: "Class IX",
        tc_status: "Available Now",
        rule_7_3_transfer_reason: "Parent transferred to Khordha.",
        previous_board_reg_no: "B/26/15001/0042",
      });
      expect(validClassX.success).toBe(true);
    });
  });

  describe("POST /api/admissions/apply server-side enforcement", () => {
    beforeEach(() => {
      vi.clearAllMocks();
      mockCheckRateLimit.mockResolvedValue({ allowed: true, unavailable: false });
      mockVerifyTurnstile.mockResolvedValue({ ok: true });
      mockGetSettings.mockResolvedValue({
        active_academic_session: "2027-28",
        admissions_open: true,
        admission_age_cutoff_month: 9,
        admission_age_cutoff_day: 1,
      });
      mockVerifyToken.mockResolvedValue({
        ok: true,
        tokenId: "tok-1",
        admissionSessionId: "sess-1",
        paymentOrderId: null,
        parentEmail: "parent@example.com",
      });
      mockFrom.mockImplementation((table: string) => {
        if (table === "admission_document_requirements") {
          return {
            select: () => ({
              eq: async () => ({ data: [], error: null }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () => ({
              eq: async () => ({ data: [], error: null }),
            }),
          }),
        };
      });
      mockRpc.mockResolvedValue({
        data: [{ application_id: "app-1", reference_no: "SPS-ADM-2027-ABC123" }],
        error: null,
      });
    });

    it("blocks manipulated API request with invalid class-age combination (HTTP 400)", async () => {
      const { POST } = await import("@/app/api/admissions/apply/route");
      const req = new NextRequest("http://localhost:3000/api/admissions/apply", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
        body: JSON.stringify({
          academic_session: "2027-28",
          applying_class: "Class V",
          student_name: "Test Child",
          date_of_birth: "2025-01-10",
          gender: "Female",
          father_name: "Test Parent",
          primary_mobile: "9439000001",
          address_line: "Khordha, Odisha",
          pin_code: "752055",
          previous_school: "Test School",
          last_class_attended: "Class IV",
          tc_status: "Available Now",
          cbse_declaration: true,
          dpdp_consent: true,
          parent_adult_confirmed: true,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
      expect(mockRpc).not.toHaveBeenCalled();
    });

    it("blocks borderline age unless manual age-eligibility review is requested", async () => {
      const { POST } = await import("@/app/api/admissions/apply/route");
      const req = new NextRequest("http://localhost:3000/api/admissions/apply", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
        body: JSON.stringify({
          academic_session: "2027-28",
          applying_class: "Class I",
          student_name: "Borderline Child",
          date_of_birth: "2022-03-01",
          gender: "Male",
          father_name: "Test Parent",
          primary_mobile: "9439000001",
          address_line: "Khordha, Odisha",
          pin_code: "752055",
          cbse_declaration: true,
          dpdp_consent: true,
          parent_adult_confirmed: true,
          age_eligibility_review_requested: false,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
      expect(mockRpc).not.toHaveBeenCalled();
    });

    it("submits eligible application without any payment (HTTP 201)", async () => {
      const { POST } = await import("@/app/api/admissions/apply/route");
      const req = new NextRequest("http://localhost:3000/api/admissions/apply", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
        body: JSON.stringify({
          academic_session: "2027-28",
          applying_class: "LKG",
          student_name: "Eligible Child",
          date_of_birth: "2023-06-15",
          gender: "Female",
          father_name: "Test Parent",
          primary_mobile: "9439000001",
          email: "parent@example.com",
          address_line: "Khordha, Odisha",
          pin_code: "752055",
          cbse_declaration: true,
          dpdp_consent: true,
          parent_adult_confirmed: true,
          media_publicity_consent: false,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(201);
      const json = (await res.json()) as { referenceNo?: string };
      expect(json.referenceNo).toBe("SPS-ADM-2027-ABC123");
      expect(mockRpc).toHaveBeenCalledTimes(1);
    });
  });
});
