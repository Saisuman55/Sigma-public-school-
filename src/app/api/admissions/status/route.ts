import { NextResponse, type NextRequest } from "next/server";
import { checkEnquiryRateLimit } from "@/lib/rate-limit";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import {
  isTrustedSameOriginRequest,
  readBoundedJsonBody,
} from "@/lib/validation/enquiry";

export const dynamic = "force-dynamic";

const DOC_TYPE_LABELS: Record<string, string> = {
  BIRTH_CERTIFICATE: "Birth Certificate",
  TRANSFER_CERTIFICATE: "Transfer Certificate (TC)",
  PREVIOUS_REPORT_CARD: "Previous Class Report Card",
  STUDENT_PHOTO: "Student Photograph",
  PARENT_GUARDIAN_PHOTO: "Parent / Guardian Photograph",
  RESIDENCE_PROOF_VERIFIED: "Residence Proof",
  CATEGORY_OR_SUPPORT_CERT: "Category / Support Certificate",
  CBSE_RULE_7_3_APPROVAL: "CBSE Rule 7.3 Supporting Approval",
  OTHER: "Supporting Document",
};

function normalizeDate(value: string): string {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  return "";
}

export async function POST(request: NextRequest) {
  if (!isTrustedSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin request denied." },
      { status: 403 }
    );
  }

  const rateLimit = await checkEnquiryRateLimit(request);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: rateLimit.unavailable
          ? "Status lookup is temporarily unavailable. Please try again shortly."
          : "Too many lookup attempts. Please wait a few minutes and try again.",
      },
      { status: rateLimit.unavailable ? 503 : 429 }
    );
  }

  const bodyResult = await readBoundedJsonBody(request, 8 * 1024);
  if (!bodyResult.ok || !bodyResult.data || typeof bodyResult.data !== "object") {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const payload = bodyResult.data as Record<string, unknown>;
  const referenceNo =
    typeof payload.referenceNo === "string"
      ? payload.referenceNo.trim().toUpperCase()
      : "";
  const email =
    typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const dateOfBirth =
    typeof payload.dateOfBirth === "string"
      ? normalizeDate(payload.dateOfBirth)
      : "";

  if (!referenceNo || referenceNo.length < 4 || referenceNo.length > 48) {
    return NextResponse.json(
      { error: "Please enter a valid application reference number." },
      { status: 400 }
    );
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please enter the parent email used during submission." },
      { status: 400 }
    );
  }
  if (!dateOfBirth) {
    return NextResponse.json(
      { error: "Please select the student's date of birth." },
      { status: 400 }
    );
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Status lookup service is currently unavailable." },
      { status: 503 }
    );
  }

  const { data: app, error: appErr } = await supabaseAdmin
    .from("admission_applications")
    .select(
      [
        "id",
        "reference_no",
        "academic_session",
        "applying_class",
        "student_name",
        "date_of_birth",
        "email",
        "status",
        "form_status",
        "physical_verification_status",
        "principal_review_required",
        "principal_review_status",
        "admission_decision",
        "allotted_class",
        "allotted_admission_no",
        "clarification_message",
        "age_eligibility_status",
        "age_eligibility_review_requested",
        "created_at",
      ].join(", ")
    )
    .eq("reference_no", referenceNo)
    .eq("date_of_birth", dateOfBirth)
    .maybeSingle();

  const row = app as Record<string, unknown> | null;
  const storedEmail =
    row && typeof row.email === "string" ? row.email.trim().toLowerCase() : "";

  if (appErr || !row || storedEmail !== email) {
    return NextResponse.json(
      {
        error:
          "No matching application found. Please verify your reference number, parent email, and student date of birth.",
      },
      { status: 404 }
    );
  }

  const { data: docs } = await supabaseAdmin
    .from("admission_application_documents")
    .select(
      "document_type, copy_review_status, original_verification_status, copy_review_notes, is_active, created_at"
    )
    .eq("application_id", String(row.id))
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  const safeDocuments = (docs ?? []).map((doc) => {
    const d = doc as Record<string, unknown>;
    const docType = typeof d.document_type === "string" ? d.document_type : "OTHER";
    const copyStatus =
      typeof d.copy_review_status === "string" ? d.copy_review_status : "uploaded";
    return {
      label: DOC_TYPE_LABELS[docType] ?? "Supporting Document",
      copyReviewStatus: copyStatus,
      originalVerificationStatus:
        typeof d.original_verification_status === "string"
          ? d.original_verification_status
          : "pending",
      parentNote:
        copyStatus === "replacement_requested" && typeof d.copy_review_notes === "string"
          ? d.copy_review_notes
          : "",
    };
  });

  return NextResponse.json(
    {
      application: {
        referenceNo: String(row.reference_no ?? ""),
        academicSession: String(row.academic_session ?? ""),
        applyingClass: String(row.applying_class ?? ""),
        studentName: String(row.student_name ?? ""),
        status: String(row.status ?? "SUBMITTED"),
        formStatus: String(row.form_status ?? "submitted"),
        physicalVerificationStatus: String(
          row.physical_verification_status ?? "pending"
        ),
        principalReviewRequired: Boolean(row.principal_review_required),
        principalReviewStatus: String(
          row.principal_review_status ?? "NOT_REQUIRED"
        ),
        admissionDecision: String(row.admission_decision ?? "not_decided"),
        allottedClass:
          typeof row.allotted_class === "string" ? row.allotted_class : "",
        allottedAdmissionNo:
          typeof row.allotted_admission_no === "string"
            ? row.allotted_admission_no
            : "",
        clarificationMessage:
          typeof row.clarification_message === "string"
            ? row.clarification_message
            : "",
        ageEligibilityStatus:
          typeof row.age_eligibility_status === "string"
            ? row.age_eligibility_status
            : "",
        ageEligibilityReviewRequested: Boolean(
          row.age_eligibility_review_requested
        ),
        submittedAt: String(row.created_at ?? ""),
      },
      documents: safeDocuments,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
