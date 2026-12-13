import { after, NextResponse, type NextRequest } from "next/server";
import { buildAdmissionOutboxJobPayloads } from "@/lib/admission-email";
import { getSchoolSettings } from "@/lib/data";
import { processEmailOutboxBatch } from "@/lib/email-outbox";
import {
  clearFormAccessCookie,
  consumeApplicationAccessToken,
  readFormAccessToken,
  verifyApplicationAccessToken,
} from "@/lib/payments/access-token";
import { checkEnquiryRateLimit, extractTrustedClientIp } from "@/lib/rate-limit";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { verifyTurnstileToken } from "@/lib/turnstile";
import {
  admissionApplicationSchema,
  evaluateClassAgeEligibility,
  MAX_ADMISSION_BODY_BYTES,
} from "@/lib/validation/admission-application";
import {
  isTrustedSameOriginRequest,
  readBoundedJsonBody,
} from "@/lib/validation/enquiry";

export async function POST(request: NextRequest) {
  if (!isTrustedSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin admission application is not permitted." },
      { status: 403 }
    );
  }

  const settings = await getSchoolSettings();
  if (settings.admissions_open === false) {
    return NextResponse.json(
      {
        error:
          settings.admissions_closed_message ||
          "Online admissions for the current session are closed. Please contact the School Office.",
      },
      { status: 403 }
    );
  }

  const bodyResult = await readBoundedJsonBody(request, MAX_ADMISSION_BODY_BYTES);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  const parsed = admissionApplicationSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message || "Invalid admission application." },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Server-side class-wise age eligibility check (cannot be bypassed by API tampering)
  const resolvedSession =
    data.academic_session || settings.active_academic_session || "2027-28";
  const ageEligibility = evaluateClassAgeEligibility({
    applyingClass: data.applying_class,
    dateOfBirth: data.date_of_birth,
    academicSession: resolvedSession,
    cutoffMonth: settings.admission_age_cutoff_month ?? 9,
    cutoffDay: settings.admission_age_cutoff_day ?? 1,
  });

  if (ageEligibility.status === "ineligible") {
    return NextResponse.json(
      { error: ageEligibility.message },
      { status: 400 }
    );
  }
  if (
    ageEligibility.status === "borderline" &&
    !data.age_eligibility_review_requested
  ) {
    return NextResponse.json(
      {
        error:
          ageEligibility.message ||
          "Please request a School Office manual age-eligibility review to submit a borderline-age application.",
      },
      { status: 400 }
    );
  }

  // Honeypot check
  if (data.website_url.trim() !== "") {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  }

  // Distributed rate limiting (no silent fallback)
  const rateCheck = await checkEnquiryRateLimit(request);
  if (rateCheck.unavailable) {
    return NextResponse.json(
      {
        error:
          "Admission submission rate-limiting is temporarily unavailable. Please try again shortly or visit the School Office.",
      },
      { status: 503 }
    );
  }
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Too many submissions from this network. Please try again in a few minutes." },
      { status: 429 }
    );
  }

  // Server-side Turnstile verification
  const clientIp = extractTrustedClientIp(request);
  const turnstileResult = await verifyTurnstileToken({
    token: data.turnstile_token,
    remoteIp: clientIp,
  });
  if (!turnstileResult.ok) {
    return NextResponse.json(
      { error: turnstileResult.error || "Human verification failed." },
      { status: 400 }
    );
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      {
        error:
          "Admission database is not configured yet. Please contact the School Office directly.",
      },
      { status: 503 }
    );
  }

  const rawAccessToken = readFormAccessToken(request, data.payment_access_token);
  const tokenCheck = await verifyApplicationAccessToken(supabaseAdmin, {
    rawToken: rawAccessToken,
    academicSession:
      data.academic_session || settings.active_academic_session || "2027-28",
    applyingClass: data.applying_class,
  });
  if (!tokenCheck.ok) {
    return NextResponse.json(
      { error: tokenCheck.error },
      { status: 401 }
    );
  }
  const verifiedToken = {
    tokenId: tokenCheck.tokenId,
    admissionSessionId: tokenCheck.admissionSessionId,
    paymentOrderId: tokenCheck.paymentOrderId,
    parentEmail: tokenCheck.parentEmail || "",
  };
  const ownerCol = verifiedToken.admissionSessionId
    ? "admission_session_id"
    : "payment_order_id";
  const ownerId = verifiedToken.admissionSessionId ?? verifiedToken.paymentOrderId;

  // Enforce required digital document uploads for the selected class
  if (typeof supabaseAdmin.from === "function" && ownerId) {
    const [{ data: requirements }, { data: uploadedDocs }] = await Promise.all([
      supabaseAdmin
        .from("admission_document_requirements")
        .select("requirement_key, label, applicable_classes, is_required, allow_manual_review_alternative")
        .eq("is_active", true),
      supabaseAdmin
        .from("admission_application_documents")
        .select("requirement_key")
        .eq(ownerCol, ownerId)
        .eq("is_active", true),
    ]);

      if (requirements && requirements.length > 0) {
        const uploadedSet = new Set(
          (uploadedDocs ?? []).map((d: { requirement_key: string }) => d.requirement_key)
        );
        const missing = requirements.filter(
          (req: {
            requirement_key: string;
            label: string;
            applicable_classes: string[];
            is_required: boolean;
            allow_manual_review_alternative: boolean;
          }) => {
            if (!req.is_required) return false;
            if (!req.applicable_classes?.includes(data.applying_class)) return false;
            if (uploadedSet.has(req.requirement_key)) return false;
            if (
              req.allow_manual_review_alternative &&
              data.age_proof_alternative_requested
            ) {
              return false;
            }
            return true;
          }
        );
        if (missing.length > 0) {
          return NextResponse.json(
            {
              error: `Please upload all required documents before submitting: ${missing
                .map((m: { label: string }) => m.label)
                .join(", ")}.`,
            },
            { status: 400 }
          );
        }
      }
    }

  let fallbackParentEmail = verifiedToken.parentEmail;
  let paymentReference = "";
  let uploadedDocuments: { label: string; fileName: string }[] = [];

  if (verifiedToken && typeof supabaseAdmin.from === "function" && ownerId) {
    const [{ data: orderRow }, { data: activeDocs }] = await Promise.all([
      verifiedToken.paymentOrderId
        ? supabaseAdmin
            .from("admission_payment_orders")
            .select("parent_email, payment_reference")
            .eq("id", verifiedToken.paymentOrderId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabaseAdmin
        .from("admission_application_documents")
        .select("document_type, original_file_name")
        .eq(ownerCol, ownerId)
        .eq("is_active", true),
    ]);
    if (orderRow?.parent_email) fallbackParentEmail = orderRow.parent_email;
    paymentReference = orderRow?.payment_reference ?? "";
    uploadedDocuments = (activeDocs ?? []).map(
      (d: { document_type: string; original_file_name: string }) => ({
        label: d.document_type,
        fileName: d.original_file_name || "Uploaded copy",
      })
    );
  }

  const outboxJobs = await buildAdmissionOutboxJobPayloads(data, {
    fallbackParentEmail,
    paymentReference,
    uploadedDocuments,
  });

  const { data: rpcRows, error } = await supabaseAdmin.rpc(
    "create_admission_application_with_outbox",
    {
      p_application: {
        idempotency_key: data.idempotency_key || null,
        payment_order_id: verifiedToken.paymentOrderId ?? null,
        admission_session_id: verifiedToken.admissionSessionId ?? null,
        academic_session:
          data.academic_session || settings.active_academic_session || "2027-28",
        applying_class: data.applying_class,
        student_name: data.student_name,
        date_of_birth: data.date_of_birth,
        gender: data.gender,
        social_category: data.social_category,
        nationality: data.nationality,
        mother_tongue: data.mother_tongue,
        blood_group: data.blood_group,
        requires_accessibility_support: data.requires_accessibility_support,
        accessibility_support_notes: data.accessibility_support_notes,
        father_name: data.father_name,
        father_occupation: data.father_occupation,
        mother_name: data.mother_name,
        mother_occupation: data.mother_occupation,
        guardian_name: data.guardian_name,
        guardian_relationship: data.guardian_relationship,
        primary_mobile: data.primary_mobile,
        alternate_mobile: data.alternate_mobile,
        email: data.email,
        address_line: data.address_line,
        city: data.city,
        state: data.state,
        pin_code: data.pin_code,
        previous_school: data.previous_school,
        previous_school_address: data.previous_school_address,
        previous_school_recognition: data.previous_school_recognition,
        previous_board: data.previous_board,
        last_class_attended: data.last_class_attended,
        last_class_passed: data.last_class_passed,
        previous_academic_session: data.previous_academic_session,
        previous_result_summary: data.previous_result_summary,
        year_of_passing: data.year_of_passing,
        tc_status: data.tc_status,
        tc_number: data.tc_number,
        tc_issue_date: data.tc_issue_date,
        transfer_reason: data.transfer_reason,
        previous_board_reg_no: data.previous_board_reg_no,
        rule_7_3_transfer_reason: data.rule_7_3_transfer_reason,
        rule_6_5_post_cutoff: data.rule_6_5_post_cutoff,
        age_eligibility_status: ageEligibility.status.toUpperCase(),
        age_eligibility_review_requested: data.age_eligibility_review_requested,
        age_eligibility_review_note: data.age_eligibility_review_note,
        age_proof_alternative_requested: data.age_proof_alternative_requested,
        age_proof_alternative_note: data.age_proof_alternative_note,
        cbse_declaration: data.cbse_declaration,
        dpdp_consent: data.dpdp_consent,
        dpdp_consent_version: "DPDP-2023-R2025-v2",
        dpdp_consent_at: new Date().toISOString(),
        parent_adult_confirmed: data.parent_adult_confirmed,
        parent_adult_verification_method:
          "EMAIL_OTP_AND_IN_PERSON_OFFICE_ID",
        media_publicity_consent: data.media_publicity_consent,
        utm_source: data.utm_source,
        utm_medium: data.utm_medium,
        utm_campaign: data.utm_campaign,
      },
      p_outbox_jobs: outboxJobs,
    }
  );

  if (error) {
    console.error("[admissions/apply] rpc_failed", { code: error.code });
    return NextResponse.json(
      { error: "Failed to save admission application. Please try again." },
      { status: 500 }
    );
  }

  const row = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;
  const applicationId = (row as { application_id?: string } | null)?.application_id;
  const referenceNo = (row as { reference_no?: string } | null)?.reference_no;

  if (!referenceNo || !applicationId) {
    return NextResponse.json(
      { error: "Unexpected response saving admission application." },
      { status: 500 }
    );
  }

  if (verifiedToken) {
    await consumeApplicationAccessToken(supabaseAdmin, {
      tokenId: verifiedToken.tokenId,
      admissionSessionId: verifiedToken.admissionSessionId,
      paymentOrderId: verifiedToken.paymentOrderId,
      applicationId,
    });
    if (verifiedToken.paymentOrderId && typeof supabaseAdmin.from === "function") {
      await supabaseAdmin
        .from("admission_form_entitlements")
        .update({
          form_access_status: "submitted",
          application_id: applicationId,
        })
        .eq("payment_order_id", verifiedToken.paymentOrderId);
    }
  }

  if (outboxJobs.length > 0) {
    after(async () => {
      try {
        await processEmailOutboxBatch("admission-apply-after", 5);
      } catch (err) {
        console.error("[admissions/apply] after_outbox_failed", {
          message: err instanceof Error ? err.message : "unknown",
        });
      }
    });
  }

  const res = NextResponse.json(
    {
      referenceNo,
      createdAt: new Date().toISOString(),
    },
    { status: 201 }
  );
  if (verifiedToken) {
    clearFormAccessCookie(res);
  }
  return res;
}
