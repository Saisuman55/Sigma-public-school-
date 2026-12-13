import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/enquiry-email", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/enquiry-email")>();
  return {
    ...actual,
    resolveAdminEmail: async () => "admissions-admin@sigmaschoolkhordha.com",
  };
});

import { buildAdmissionOutboxJobPayloads } from "@/lib/admission-email";
import { admissionApplicationSchema } from "@/lib/validation/admission-application";

describe("Post-submission parent & admin admission confirmation emails", () => {
  it("generates styled ADMIN_NOTIFICATION and PARENT_CONFIRMATION with fallback email & document checklist", async () => {
    const parsed = admissionApplicationSchema.parse({
      academic_session: "2027-28",
      applying_class: "Class I",
      student_name: "AARAV MOHANTY",
      date_of_birth: "2021-04-10",
      gender: "Male",
      mother_name: "Subhalaxmi Mohanty",
      primary_mobile: "9439361634",
      email: "",
      address_line: "Plot 14, B.D.A. Colony",
      city: "Khordha",
      state: "Odisha",
      pin_code: "752055",
      cbse_declaration: true,
      dpdp_consent: true,
      parent_adult_confirmed: true,
    });

    const jobs = await buildAdmissionOutboxJobPayloads(parsed, {
      fallbackParentEmail: "parent.verified@example.com",
      paymentReference: "SPS-ADM-PAY-123456ABCDEF",
      uploadedDocuments: [
        { label: "BIRTH_CERTIFICATE", fileName: "birth-cert.pdf" },
        { label: "STUDENT_PHOTO", fileName: "student.jpg" },
      ],
    });

    expect(jobs).toHaveLength(2);

    const adminJob = jobs.find((j) => j.email_kind === "ADMIN_NOTIFICATION");
    expect(adminJob?.recipient_email).toBe("admissions-admin@sigmaschoolkhordha.com");
    expect(adminJob?.html_body).toContain("SPS-ADM-PAY-123456ABCDEF");
    expect(adminJob?.html_body).toContain("Pending Original Verification");
    expect(adminJob?.html_body).toContain("short-lived signed link in Admin Portal");
    // Child PII & document filenames/links must NOT be exposed in admin email
    expect(adminJob?.subject).not.toContain("AARAV MOHANTY");
    expect(adminJob?.html_body).not.toContain("AARAV MOHANTY");
    expect(adminJob?.html_body).not.toContain("2021-04-10");
    expect(adminJob?.html_body).not.toContain("9439361634");
    expect(adminJob?.html_body).not.toContain("birth-cert.pdf");

    const parentJob = jobs.find((j) => j.email_kind === "PARENT_CONFIRMATION");
    expect(parentJob?.recipient_email).toBe("parent.verified@example.com");
    expect(parentJob?.subject).toContain("Thank You – Admission Form Submitted");
    expect(parentJob?.html_body).toContain("Physical Verification Pending");
    expect(parentJob?.html_body).toContain("birth-cert.pdf");
    expect(parentJob?.html_body).toContain("does not by itself confirm admission");
    expect(parentJob?.html_body).not.toContain("does not process online fee payments");
  });
});
