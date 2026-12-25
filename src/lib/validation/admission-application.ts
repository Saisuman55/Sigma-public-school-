import { z } from "zod";
import { ALLOWED_CLASSES, type AllowedClass } from "@/lib/types";

export const MAX_ADMISSION_BODY_BYTES = 32 * 1024; // 32 KB

const CLASSES_REQUIRING_PREVIOUS_SCHOOL: ReadonlySet<AllowedClass> = new Set([
  "Class II",
  "Class III",
  "Class IV",
  "Class V",
  "Class VI",
  "Class VII",
  "Class VIII",
  "Class IX",
  "Class X",
]);

/**
 * Configurable Odisha / NEP-2020 minimum age (in years) advisory map as of
 * the School's configured cut-off date (default: 1 September per Odisha S&ME).
 */
export const CLASS_AGE_ADVISORY_YEARS: Record<AllowedClass, number> = {
  "Pre-Nursery": 3,
  Nursery: 3,
  LKG: 4,
  UKG: 5,
  "Class I": 6,
  "Class II": 7,
  "Class III": 8,
  "Class IV": 9,
  "Class V": 10,
  "Class VI": 11,
  "Class VII": 12,
  "Class VIII": 13,
  "Class IX": 14,
  "Class X": 15,
};

/**
 * Class-wise age bands in total months on the configured cut-off date.
 * Odisha S&ME / NEP 2020 sets 6+ years for Class I (cut-off 1 September).
 */
export const CLASS_AGE_BAND_MONTHS: Record<
  AllowedClass,
  { minMonths: number; maxMonths: number; label: string }
> = {
  "Pre-Nursery": { minMonths: 30, maxMonths: 54, label: "2.5 – 4.5 years" },
  Nursery: { minMonths: 36, maxMonths: 60, label: "3 – 5 years" },
  LKG: { minMonths: 48, maxMonths: 72, label: "4 – 6 years" },
  UKG: { minMonths: 60, maxMonths: 84, label: "5 – 7 years" },
  "Class I": { minMonths: 72, maxMonths: 96, label: "6 – 8 years" },
  "Class II": { minMonths: 84, maxMonths: 108, label: "7 – 9 years" },
  "Class III": { minMonths: 96, maxMonths: 120, label: "8 – 10 years" },
  "Class IV": { minMonths: 108, maxMonths: 132, label: "9 – 11 years" },
  "Class V": { minMonths: 120, maxMonths: 144, label: "10 – 12 years" },
  "Class VI": { minMonths: 132, maxMonths: 156, label: "11 – 13 years" },
  "Class VII": { minMonths: 144, maxMonths: 168, label: "12 – 14 years" },
  "Class VIII": { minMonths: 156, maxMonths: 180, label: "13 – 15 years" },
  "Class IX": { minMonths: 168, maxMonths: 192, label: "14 – 16 years" },
  "Class X": { minMonths: 180, maxMonths: 204, label: "15 – 17 years" },
};

export type ClassAgeEligibilityStatus =
  | "eligible"
  | "borderline"
  | "ineligible"
  | "unknown";

export interface ClassAgeEligibilityResult {
  status: ClassAgeEligibilityStatus;
  ageYears: number | null;
  ageMonths: number | null;
  totalMonths: number | null;
  expectedBandLabel: string;
  cutoffYear: number;
  message: string;
  requiresManualReview: boolean;
}

export function extractSessionStartYear(academicSession?: string): number {
  const match = academicSession?.trim().match(/^(\d{4})/);
  return match ? Number.parseInt(match[1], 10) : 2027;
}

export function evaluateClassAgeEligibility(params: {
  applyingClass: AllowedClass | "";
  dateOfBirth: string;
  academicSession?: string;
  cutoffMonth?: number;
  cutoffDay?: number;
}): ClassAgeEligibilityResult {
  const cutoffYear = extractSessionStartYear(params.academicSession);
  const cutoffMonth = params.cutoffMonth ?? 9;
  const cutoffDay = params.cutoffDay ?? 1;

  if (!params.applyingClass || !params.dateOfBirth) {
    return {
      status: "unknown",
      ageYears: null,
      ageMonths: null,
      totalMonths: null,
      expectedBandLabel: params.applyingClass
        ? CLASS_AGE_BAND_MONTHS[params.applyingClass].label
        : "",
      cutoffYear,
      message: "",
      requiresManualReview: false,
    };
  }

  const band = CLASS_AGE_BAND_MONTHS[params.applyingClass];
  const age = computeAgeOnCutoffDate(
    params.dateOfBirth,
    cutoffYear,
    cutoffMonth,
    cutoffDay
  );

  if (!age) {
    return {
      status: "ineligible",
      ageYears: null,
      ageMonths: null,
      totalMonths: null,
      expectedBandLabel: band.label,
      cutoffYear,
      message:
        "Date of birth is invalid or falls after the academic session cut-off date.",
      requiresManualReview: false,
    };
  }

  const totalMonths = age.years * 12 + age.months;
  if (totalMonths >= band.minMonths && totalMonths <= band.maxMonths) {
    return {
      status: "eligible",
      ageYears: age.years,
      ageMonths: age.months,
      totalMonths,
      expectedBandLabel: band.label,
      cutoffYear,
      message: `Age (${age.years} yrs ${age.months} mos) is within the ${band.label} guideline for ${params.applyingClass}.`,
      requiresManualReview: false,
    };
  }

  const diffMonths =
    totalMonths < band.minMonths
      ? band.minMonths - totalMonths
      : totalMonths - band.maxMonths;

  // Borderline within 18 months can request School Office manual eligibility review
  if (diffMonths <= 18 && totalMonths >= 24) {
    const direction = totalMonths < band.minMonths ? "below" : "above";
    return {
      status: "borderline",
      ageYears: age.years,
      ageMonths: age.months,
      totalMonths,
      expectedBandLabel: band.label,
      cutoffYear,
      message: `Calculated age (${age.years} yrs ${age.months} mos) is ${diffMonths} month(s) ${direction} the ${band.label} guideline for ${params.applyingClass}. You may request a School Office manual age-eligibility review below.`,
      requiresManualReview: true,
    };
  }

  return {
    status: "ineligible",
    ageYears: age.years,
    ageMonths: age.months,
    totalMonths,
    expectedBandLabel: band.label,
    cutoffYear,
    message: `Calculated age (${age.years} yrs ${age.months} mos) is outside the eligible range (${band.label}) for ${params.applyingClass}. Please select the appropriate class or contact the School Office.`,
    requiresManualReview: false,
  };
}

export function computeAgeOnCutoffDate(
  dobIso: string,
  cutoffYear: number,
  cutoffMonth = 9,
  cutoffDay = 1
): { years: number; months: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dobIso)) return null;
  const [y, m, d] = dobIso.split("-").map(Number);
  const birth = new Date(Date.UTC(y, m - 1, d));
  if (
    Number.isNaN(birth.getTime()) ||
    birth.getUTCFullYear() !== y ||
    birth.getUTCMonth() !== m - 1 ||
    birth.getUTCDate() !== d
  ) {
    return null;
  }

  const cutoff = new Date(Date.UTC(cutoffYear, cutoffMonth - 1, cutoffDay));
  if (birth > cutoff) return null;

  let years = cutoff.getUTCFullYear() - birth.getUTCFullYear();
  let months = cutoff.getUTCMonth() - birth.getUTCMonth();
  if (cutoff.getUTCDate() < birth.getUTCDate()) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months };
}

export const admissionApplicationSchema = z
  .object({
    academic_session: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}$/, "Invalid academic session format (expected YYYY-YY).")
      .optional()
      .default("2027-28"),
    applying_class: z.enum(ALLOWED_CLASSES, {
      message: "Applying class must be between Pre-Nursery and Class X.",
    }),
    student_name: z
      .string()
      .trim()
      .min(2, "Student full name is required.")
      .max(120, "Student full name must be 120 characters or fewer."),
    date_of_birth: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid Date of Birth (YYYY-MM-DD)."),
    gender: z.enum(["Male", "Female", "Other"], {
      message: "Please select student gender.",
    }),
    social_category: z.string().trim().max(40).optional().default(""),
    nationality: z.string().trim().min(2).max(60).optional().default("Indian"),
    mother_tongue: z.string().trim().max(60).optional().default(""),
    blood_group: z.string().trim().max(12).optional().default(""),

    // Private accessibility / learning support
    requires_accessibility_support: z.boolean().optional().default(false),
    accessibility_support_notes: z.string().trim().max(400).optional().default(""),

    // Parent / Lawful Guardian (at least one required)
    father_name: z.string().trim().max(120).optional().default(""),
    father_occupation: z.string().trim().max(120).optional().default(""),
    mother_name: z.string().trim().max(120).optional().default(""),
    mother_occupation: z.string().trim().max(120).optional().default(""),
    guardian_name: z.string().trim().max(120).optional().default(""),
    guardian_relationship: z.string().trim().max(80).optional().default(""),

    primary_mobile: z
      .string()
      .transform((val) => val.replace(/\D/g, ""))
      .refine((val) => /^[6-9]\d{9}$/.test(val), {
        message: "Please provide a valid 10-digit Indian primary mobile number.",
      }),
    alternate_mobile: z
      .string()
      .optional()
      .default("")
      .transform((val) => val.replace(/\D/g, "")),
    email: z
      .string()
      .trim()
      .max(160, "Email address must be 160 characters or fewer.")
      .optional()
      .default(""),
    address_line: z
      .string()
      .trim()
      .min(5, "Complete residential address is required.")
      .max(300, "Address must be 300 characters or fewer."),
    city: z
      .string()
      .trim()
      .min(2, "City / Town is required.")
      .max(80)
      .optional()
      .default("Khordha"),
    state: z
      .string()
      .trim()
      .min(2, "State is required.")
      .max(80)
      .optional()
      .default("Odisha"),
    pin_code: z
      .string()
      .trim()
      .regex(/^[1-9]\d{5}$/, "Please provide a valid 6-digit Indian PIN code."),

    // Previous Academic Record & Rule 7.3 / 6.5
    previous_school: z.string().trim().max(200).optional().default(""),
    previous_school_address: z.string().trim().max(250).optional().default(""),
    previous_school_recognition: z.string().trim().max(120).optional().default(""),
    previous_board: z.string().trim().max(80).optional().default(""),
    last_class_attended: z.string().trim().max(40).optional().default(""),
    last_class_passed: z.string().trim().max(40).optional().default(""),
    previous_academic_session: z.string().trim().max(20).optional().default(""),
    previous_result_summary: z.string().trim().max(80).optional().default(""),
    year_of_passing: z.string().trim().max(10).optional().default(""),
    tc_status: z.string().trim().max(80).optional().default(""),
    tc_number: z.string().trim().max(60).optional().default(""),
    tc_issue_date: z.string().trim().max(20).optional().default(""),
    transfer_reason: z.string().trim().max(300).optional().default(""),
    previous_board_reg_no: z.string().trim().max(60).optional().default(""),
    rule_7_3_transfer_reason: z.string().trim().max(500).optional().default(""),
    rule_6_5_post_cutoff: z.boolean().optional().default(false),
    age_eligibility_review_requested: z.boolean().optional().default(false),
    age_eligibility_review_note: z.string().trim().max(400).optional().default(""),
    age_proof_alternative_requested: z.boolean().optional().default(false),
    age_proof_alternative_note: z.string().trim().max(400).optional().default(""),

    // Declarations & DPDP Verifiable Parental Consent
    cbse_declaration: z.literal(true, {
      message: "You must confirm the truthfulness declaration.",
    }),
    dpdp_consent: z.literal(true, {
      message: "DPDP parental/guardian consent is required.",
    }),
    parent_adult_confirmed: z.literal(true, {
      message:
        "Confirm that you are an adult (18+) parent or lawful guardian of the child.",
    }),
    // Separate optional media / publicity consent (never bundled with admission consent)
    media_publicity_consent: z.boolean().optional().default(false),

    // Anti-bot, payment token & idempotency
    payment_access_token: z.string().trim().max(128).optional().default(""),
    website_url: z.string().optional().default(""),
    turnstile_token: z.string().max(4096).optional().default(""),
    idempotency_key: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_-]{16,128}$/, "Invalid idempotency key.")
      .optional(),
    utm_source: z.string().trim().max(120).optional().default(""),
    utm_medium: z.string().trim().max(120).optional().default(""),
    utm_campaign: z.string().trim().max(120).optional().default(""),
  })
  .strict()
  .superRefine((data, ctx) => {
    // 1. Validate DOB is a real past date (and not future / unreasonable > 25 yrs)
    const [y, m, d] = data.date_of_birth.split("-").map(Number);
    const dobDate = new Date(Date.UTC(y, m - 1, d));
    const now = new Date();
    if (
      Number.isNaN(dobDate.getTime()) ||
      dobDate.getUTCFullYear() !== y ||
      dobDate.getUTCMonth() !== m - 1 ||
      dobDate.getUTCDate() !== d ||
      dobDate >= now ||
      y < now.getUTCFullYear() - 25
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["date_of_birth"],
        message: "Please enter a valid Date of Birth.",
      });
    }

    // 2. At least one parent or lawful guardian is required
    const hasFather = data.father_name.length >= 2;
    const hasMother = data.mother_name.length >= 2;
    const hasGuardian =
      data.guardian_name.length >= 2 && data.guardian_relationship.length >= 2;

    if (data.guardian_name.length >= 2 && data.guardian_relationship.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["guardian_relationship"],
        message: "Please specify the lawful guardian's relationship to the student.",
      });
    }

    if (!hasFather && !hasMother && !hasGuardian) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["father_name"],
        message:
          "Provide at least one parent's name (Father or Mother) or a Lawful Guardian with relationship.",
      });
    }

    if (
      data.age_eligibility_review_requested &&
      data.age_eligibility_review_note.length < 5
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["age_eligibility_review_note"],
        message:
          "Please provide a brief reason for requesting manual age-eligibility review.",
      });
    }

    // 3. Optional alternate mobile check
    if (data.alternate_mobile && !/^[6-9]\d{9}$/.test(data.alternate_mobile)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["alternate_mobile"],
        message: "Alternate mobile must be a valid 10-digit Indian mobile number.",
      });
    }

    // 4. Optional email format check
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "Please provide a valid email address or leave it blank.",
      });
    }

    // 5. Previous school & TC required for Classes II–X
    if (CLASSES_REQUIRING_PREVIOUS_SCHOOL.has(data.applying_class)) {
      if (data.previous_school.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["previous_school"],
          message:
            "Previous school name is required for admission to Classes II–X.",
        });
      }
      if (!data.last_class_attended) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["last_class_attended"],
          message: "Last class attended is required for Classes II–X.",
        });
      }
      if (!data.tc_status) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["tc_status"],
          message: "Transfer Certificate (TC) status is required for Classes II–X.",
        });
      }
    }

    // 6. CBSE Rule 7.3 transfer reason & Class IX Reg No required for Class X Principal review
    if (data.applying_class === "Class X") {
      if (data.previous_board_reg_no.length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["previous_board_reg_no"],
          message:
            "Under CBSE Rule 7.3, please enter the student's CBSE Class IX Registration Number (or previous board roll/registration ID).",
        });
      }
      if (data.rule_7_3_transfer_reason.length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["rule_7_3_transfer_reason"],
          message:
            "Under CBSE Rule 7.3, please specify the transfer/relocation reason for Class X Principal-level eligibility review.",
        });
      }
    }
  });

export type ValidatedAdmissionApplication = z.infer<
  typeof admissionApplicationSchema
>;
