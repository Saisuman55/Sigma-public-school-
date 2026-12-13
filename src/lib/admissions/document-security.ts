import type { AdmissionDocumentRequirement } from "@/lib/types";

export const MANDATORY_FORM_PURCHASE_DISCLAIMER =
  "Payment of ₹100 is for purchasing the Sigma Public School Admission Form only. Purchase and submission of the form do not guarantee admission. Parents must submit the completed form with applicable document copies online and present the corresponding original documents at the school for physical verification. Final admission decisions are made separately by the school.";

export const PHYSICAL_VERIFICATION_PENDING_NOTICE =
  "Your online admission form has been submitted successfully. Please visit Sigma Public School, Khordha, with the original documents corresponding to the copies uploaded with your application. The School Office will verify the originals.";

export const SECTION_D_DOCUMENT_INTRO =
  "Please upload clear scanned copies or photographs of all applicable documents listed below. After submitting the online application, parents must visit Sigma Public School with the corresponding original documents for physical verification by the School Office. Uploading a digital copy does not replace physical verification of the original document.";

export const DEFAULT_DOCUMENT_REQUIREMENTS: AdmissionDocumentRequirement[] = [
  {
    id: "req-student-photo",
    requirement_key: "student_photo",
    document_type: "STUDENT_PHOTO",
    label: "Student Passport-Size Photograph",
    description: "Clear recent colour photograph of the student (JPG or PNG).",
    applicable_classes: [
      "Pre-Nursery", "Nursery", "LKG", "UKG",
      "Class I", "Class II", "Class III", "Class IV", "Class V",
      "Class VI", "Class VII", "Class VIII", "Class IX", "Class X",
    ],
    is_required: true,
    allow_manual_review_alternative: false,
    max_file_size_mb: 3,
    display_order: 1,
    is_active: true,
  },
  {
    id: "req-birth-cert",
    requirement_key: "birth_certificate",
    document_type: "BIRTH_CERTIFICATE",
    label: "Birth Certificate / Applicable Proof of Age",
    description:
      "Clear copy or photo of Birth Certificate. If unavailable, select the School Office manual review option.",
    applicable_classes: [
      "Pre-Nursery", "Nursery", "LKG", "UKG",
      "Class I", "Class II", "Class III", "Class IV", "Class V",
      "Class VI", "Class VII", "Class VIII", "Class IX", "Class X",
    ],
    is_required: true,
    allow_manual_review_alternative: true,
    max_file_size_mb: 5,
    display_order: 2,
    is_active: true,
  },
  {
    id: "req-tc",
    requirement_key: "transfer_certificate",
    document_type: "TRANSFER_CERTIFICATE",
    label: "Transfer Certificate (TC)",
    description:
      "Transfer Certificate from previous school (required for Classes II to X; original must be submitted at verification).",
    applicable_classes: [
      "Class II", "Class III", "Class IV", "Class V",
      "Class VI", "Class VII", "Class VIII", "Class IX", "Class X",
    ],
    is_required: true,
    allow_manual_review_alternative: false,
    max_file_size_mb: 5,
    display_order: 3,
    is_active: true,
  },
  {
    id: "req-report-card",
    requirement_key: "previous_report_card",
    document_type: "PREVIOUS_REPORT_CARD",
    label: "Previous School Report Card / Marks Statement",
    description: "Most recent annual/term progress report from previous school.",
    applicable_classes: [
      "Class I", "Class II", "Class III", "Class IV", "Class V",
      "Class VI", "Class VII", "Class VIII", "Class IX", "Class X",
    ],
    is_required: false,
    allow_manual_review_alternative: false,
    max_file_size_mb: 5,
    display_order: 4,
    is_active: true,
  },
  {
    id: "req-parent-photo",
    requirement_key: "parent_guardian_photo",
    document_type: "PARENT_GUARDIAN_PHOTO",
    label: "Parent / Legal Guardian Passport Photograph",
    description: "Recent passport-size photograph of parent or lawful guardian.",
    applicable_classes: [
      "Pre-Nursery", "Nursery", "LKG", "UKG",
      "Class I", "Class II", "Class III", "Class IV", "Class V",
      "Class VI", "Class VII", "Class VIII", "Class IX", "Class X",
    ],
    is_required: true,
    allow_manual_review_alternative: false,
    max_file_size_mb: 3,
    display_order: 5,
    is_active: true,
  },
  {
    id: "req-residence",
    requirement_key: "residence_proof",
    document_type: "RESIDENCE_PROOF_VERIFIED",
    label: "Residential Address Proof",
    description:
      "Utility bill, Voter ID, Driving Licence, Passport, or Ration Card (do not upload Aadhaar by default).",
    applicable_classes: [
      "Pre-Nursery", "Nursery", "LKG", "UKG",
      "Class I", "Class II", "Class III", "Class IV", "Class V",
      "Class VI", "Class VII", "Class VIII", "Class IX", "Class X",
    ],
    is_required: true,
    allow_manual_review_alternative: false,
    max_file_size_mb: 5,
    display_order: 6,
    is_active: true,
  },
  {
    id: "req-supporting",
    requirement_key: "supporting_documents",
    document_type: "OTHER",
    label: "Other Approved Supporting Documents (Optional)",
    description:
      "Category certificate, CWSN support note, or CBSE Rule 7.3 transfer approval if applicable.",
    applicable_classes: [
      "Pre-Nursery", "Nursery", "LKG", "UKG",
      "Class I", "Class II", "Class III", "Class IV", "Class V",
      "Class VI", "Class VII", "Class VIII", "Class IX", "Class X",
    ],
    is_required: false,
    allow_manual_review_alternative: false,
    max_file_size_mb: 5,
    display_order: 7,
    is_active: true,
  },
];

export type MagicByteCheckResult =
  | { ok: true; mimeType: "application/pdf" | "image/jpeg" | "image/png"; ext: "pdf" | "jpg" | "png" }
  | { ok: false; error: string };

/**
 * Validates uploaded file content using actual magic bytes rather than
 * trusting browser-supplied MIME headers or filenames.
 */
export function verifyFileMagicBytes(bytes: Uint8Array): MagicByteCheckResult {
  if (bytes.length < 8) {
    return { ok: false, error: "Uploaded file is empty or corrupted." };
  }

  // PDF: %PDF- (0x25 0x50 0x44 0x46 0x2D)
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return { ok: true, mimeType: "application/pdf", ext: "pdf" };
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ok: true, mimeType: "image/jpeg", ext: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ok: true, mimeType: "image/png", ext: "png" };
  }

  return {
    ok: false,
    error: "Unsupported file format. Only valid PDF, JPG, JPEG, or PNG files are accepted.",
  };
}
