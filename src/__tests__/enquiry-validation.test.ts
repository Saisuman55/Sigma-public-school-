import { describe, expect, it } from "vitest";
import {
  enquiryPayloadSchema,
  MAX_ENQUIRY_BODY_BYTES,
  readBoundedJsonBody,
} from "@/lib/validation/enquiry";

const VALID_PAYLOAD = {
  parent_name: "Rajesh Mohanty",
  mobile: "9439361634",
  email: "parent@example.com",
  student_name: "Aarav Mohanty",
  interested_class: "Class V",
  preferred_callback_method: "Phone",
  preferred_callback_time: "Morning (9:00 AM – 12:00 PM)",
  message: "Interested in campus visit.",
  dpdp_consent: true,
  website_url: "",
  idempotency_key: "1234567890abcdef1234",
};

describe("Admission enquiry validation", () => {
  it("accepts a valid Pre-Nursery to Class X enquiry", () => {
    const res = enquiryPayloadSchema.safeParse(VALID_PAYLOAD);
    expect(res.success).toBe(true);
  });

  it("rejects Class XI or Class XII", () => {
    const res = enquiryPayloadSchema.safeParse({
      ...VALID_PAYLOAD,
      interested_class: "Class XI",
    });
    expect(res.success).toBe(false);
  });

  it("rejects invalid Indian mobile numbers", () => {
    const res = enquiryPayloadSchema.safeParse({
      ...VALID_PAYLOAD,
      mobile: "1234567890",
    });
    expect(res.success).toBe(false);
  });

  it("rejects missing or invalid email addresses", () => {
    const missing = enquiryPayloadSchema.safeParse({
      ...VALID_PAYLOAD,
      email: "",
    });
    expect(missing.success).toBe(false);

    const invalid = enquiryPayloadSchema.safeParse({
      ...VALID_PAYLOAD,
      email: "not-an-email",
    });
    expect(invalid.success).toBe(false);
  });

  it("rejects missing DPDP consent", () => {
    const res = enquiryPayloadSchema.safeParse({
      ...VALID_PAYLOAD,
      dpdp_consent: false,
    });
    expect(res.success).toBe(false);
  });

  it("rejects arbitrary extra properties (.strict)", () => {
    const res = enquiryPayloadSchema.safeParse({
      ...VALID_PAYLOAD,
      is_admin: true,
    });
    expect(res.success).toBe(false);
  });

  it("enforces bounded streaming body size even without Content-Length", async () => {
    const huge = JSON.stringify({
      ...VALID_PAYLOAD,
      message: "a".repeat(MAX_ENQUIRY_BODY_BYTES + 500),
    });
    const req = new Request("http://localhost:3000/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: huge,
    });
    const res = await readBoundedJsonBody(req, MAX_ENQUIRY_BODY_BYTES);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(413);
    }
  });
});
