import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { admissionApplicationSchema } from "@/lib/validation/admission-application";

const mockRpc = vi.fn();
const mockGetSchoolSettings = vi.fn();
const mockCheckRateLimit = vi.fn();
const mockVerifyTurnstile = vi.fn();
const mockBuildOutbox = vi.fn();
const mockProcessOutbox = vi.fn();
const mockVerifyAccessToken = vi.fn();
const mockConsumeAccessToken = vi.fn();

vi.mock("next/server", async () => {
  const actual = await vi.importActual<typeof import("next/server")>("next/server");
  return {
    ...actual,
    after: (fn: () => void) => {
      void fn;
    },
  };
});

vi.mock("@/lib/data", () => ({
  getSchoolSettings: () => mockGetSchoolSettings(),
}));

vi.mock("@/lib/rate-limit", () => ({
  checkEnquiryRateLimit: () => mockCheckRateLimit(),
  extractTrustedClientIp: () => "127.0.0.1",
}));

vi.mock("@/lib/turnstile", () => ({
  verifyTurnstileToken: () => mockVerifyTurnstile(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createServiceRoleClient: () => ({
    rpc: mockRpc,
  }),
}));

vi.mock("@/lib/admission-email", () => ({
  buildAdmissionOutboxJobPayloads: () => mockBuildOutbox(),
}));

vi.mock("@/lib/email-outbox", () => ({
  processEmailOutboxBatch: () => mockProcessOutbox(),
}));

vi.mock("@/lib/payments/access-token", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/payments/access-token")>();
  return {
    ...actual,
    verifyApplicationAccessToken: (...args: unknown[]) =>
      mockVerifyAccessToken(...args),
    consumeApplicationAccessToken: (...args: unknown[]) =>
      mockConsumeAccessToken(...args),
  };
});

const VALID_PRE_NURSERY = {
  academic_session: "2027-28",
  applying_class: "Pre-Nursery",
  student_name: "AARAV MOHANTY",
  date_of_birth: "2024-02-15",
  gender: "Male",
  mother_name: "Subhalaxmi Mohanty",
  primary_mobile: "9439361634",
  address_line: "Plot 14, B.D.A. Colony",
  city: "Khordha",
  state: "Odisha",
  pin_code: "752055",
  cbse_declaration: true,
  dpdp_consent: true,
  parent_adult_confirmed: true,
  website_url: "",
  idempotency_key: "adm-test-idempotency-123456",
};

describe("Admission application schema & POST /api/admissions/apply", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSchoolSettings.mockResolvedValue({
      admissions_open: true,
      active_academic_session: "2027-28",
      admission_fee_paise: 0,
    });
    mockVerifyAccessToken.mockResolvedValue({
      ok: false,
      error: "Missing or invalid payment access token.",
    });
    mockConsumeAccessToken.mockResolvedValue(true);
    mockCheckRateLimit.mockResolvedValue({ allowed: true, unavailable: false });
    mockVerifyTurnstile.mockResolvedValue({ ok: true });
    mockBuildOutbox.mockResolvedValue([]);
    mockRpc.mockResolvedValue({
      data: [{ application_id: "app-1", reference_no: "SPS-ADM-2027-AB12CD" }],
      error: null,
    });
  });

  it("accepts valid Pre-Nursery application with only mother_name", () => {
    const res = admissionApplicationSchema.safeParse(VALID_PRE_NURSERY);
    expect(res.success).toBe(true);
  });

  it("rejects Class XI and Class XII", () => {
    const res = admissionApplicationSchema.safeParse({
      ...VALID_PRE_NURSERY,
      applying_class: "Class XI",
    });
    expect(res.success).toBe(false);
  });

  it("rejects invalid Indian mobile or 6-digit PIN code", () => {
    const badMobile = admissionApplicationSchema.safeParse({
      ...VALID_PRE_NURSERY,
      primary_mobile: "1234567890",
    });
    expect(badMobile.success).toBe(false);

    const badPin = admissionApplicationSchema.safeParse({
      ...VALID_PRE_NURSERY,
      pin_code: "00123",
    });
    expect(badPin.success).toBe(false);
  });

  it("rejects when neither parent nor lawful guardian is provided", () => {
    const res = admissionApplicationSchema.safeParse({
      ...VALID_PRE_NURSERY,
      mother_name: "",
      father_name: "",
      guardian_name: "",
    });
    expect(res.success).toBe(false);
  });

  it("requires previous school and TC status for Classes II–X", () => {
    const res = admissionApplicationSchema.safeParse({
      ...VALID_PRE_NURSERY,
      applying_class: "Class V",
      date_of_birth: "2016-05-10",
    });
    expect(res.success).toBe(false);
  });

  it("requires Rule 7.3 transfer reason for Class X Principal review", () => {
    const res = admissionApplicationSchema.safeParse({
      ...VALID_PRE_NURSERY,
      applying_class: "Class X",
      date_of_birth: "2012-04-12",
      previous_school: "DAV Public School",
      last_class_attended: "Class IX",
      tc_status: "Available Now",
      rule_7_3_transfer_reason: "",
    });
    expect(res.success).toBe(false);
  });

  it("requires DPDP consent and adult parent/guardian confirmation", () => {
    const res = admissionApplicationSchema.safeParse({
      ...VALID_PRE_NURSERY,
      parent_adult_confirmed: false,
    });
    expect(res.success).toBe(false);
  });

  it("returns 403 when admissions_open is false in school_settings", async () => {
    mockGetSchoolSettings.mockResolvedValue({
      admissions_open: false,
      admissions_closed_message: "Admissions closed for 2027-28.",
    });
    const { POST } = await import("@/app/api/admissions/apply/route");
    const req = new NextRequest("http://localhost:3000/api/admissions/apply", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        origin: "http://localhost:3000",
        host: "localhost:3000",
      },
      body: JSON.stringify(VALID_PRE_NURSERY),
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it("rejects filled honeypot with 400 and does not call RPC", async () => {
    const { POST } = await import("@/app/api/admissions/apply/route");
    const req = new NextRequest("http://localhost:3000/api/admissions/apply", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        origin: "http://localhost:3000",
        host: "localhost:3000",
      },
      body: JSON.stringify({
        ...VALID_PRE_NURSERY,
        website_url: "https://spam.example",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("persists via create_admission_application_with_outbox RPC and returns atomic referenceNo", async () => {
    mockVerifyAccessToken.mockResolvedValue({
      ok: true,
      tokenId: "sess-1",
      admissionSessionId: "sess-1",
      paymentOrderId: null,
      academicSession: "2027-28",
      applyingClass: "Pre-Nursery",
      parentEmail: "parent@example.com",
    });
    const { POST } = await import("@/app/api/admissions/apply/route");
    const req = new NextRequest("http://localhost:3000/api/admissions/apply", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        origin: "http://localhost:3000",
        host: "localhost:3000",
      },
      body: JSON.stringify(VALID_PRE_NURSERY),
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const body = (await res.json()) as { referenceNo?: string };
    expect(body.referenceNo).toBe("SPS-ADM-2027-AB12CD");
    expect(mockRpc).toHaveBeenCalledWith(
      "create_admission_application_with_outbox",
      expect.any(Object)
    );
  });

  it("returns 401 when admission session token is missing", async () => {
    mockVerifyAccessToken.mockResolvedValue({
      ok: false,
      error: "Missing or invalid admission session token.",
    });
    const { POST } = await import("@/app/api/admissions/apply/route");
    const req = new NextRequest("http://localhost:3000/api/admissions/apply", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        origin: "http://localhost:3000",
        host: "localhost:3000",
      },
      body: JSON.stringify(VALID_PRE_NURSERY),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("accepts and consumes valid payment_access_token when fee is 10000 paise", async () => {
    mockGetSchoolSettings.mockResolvedValue({
      admissions_open: true,
      active_academic_session: "2027-28",
      admission_fee_paise: 10000,
    });
    mockVerifyAccessToken.mockResolvedValue({
      ok: true,
      tokenId: "tok-1",
      paymentOrderId: "ord-1",
      academicSession: "2027-28",
      applyingClass: "Pre-Nursery",
    });
    mockRpc.mockResolvedValue({
      data: [{ application_id: "app-1", reference_no: "SPS-ADM-2027-AB12CD" }],
      error: null,
    });

    const { POST } = await import("@/app/api/admissions/apply/route");
    const req = new NextRequest("http://localhost:3000/api/admissions/apply", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        origin: "http://localhost:3000",
        host: "localhost:3000",
      },
      body: JSON.stringify({
        ...VALID_PRE_NURSERY,
        payment_access_token: "valid-token-value-with-length-over-32-chars",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    expect(mockConsumeAccessToken).toHaveBeenCalled();
  });
});
