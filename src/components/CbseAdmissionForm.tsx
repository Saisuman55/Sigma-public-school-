"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCheck2,
  FileText,
  Loader2,
  MailCheck,
  MessageCircle,
  Phone,
  Printer,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  UnlockedPurchaseReceipt,
  UploadedDocumentItem,
} from "@/components/AdmissionFeeGate";
import { SinglePageA4PrintForm } from "@/components/admissions/SinglePageA4PrintForm";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_DOCUMENT_REQUIREMENTS,
  PHYSICAL_VERIFICATION_PENDING_NOTICE,
  SECTION_D_DOCUMENT_INTRO,
} from "@/lib/admissions/document-security";
import {
  ALLOWED_CLASSES,
  type AdmissionDocumentRequirement,
  type AllowedClass,
  type DisclosureInfo,
  type SchoolSettings,
  type TcStatus,
} from "@/lib/types";
import {
  CLASS_AGE_ADVISORY_YEARS,
  computeAgeOnCutoffDate,
  evaluateClassAgeEligibility,
} from "@/lib/validation/admission-application";

const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";

const CLASSES_SHOWING_PREV_ACADEMICS: ReadonlySet<AllowedClass> = new Set([
  "Class I",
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

const CLASSES_REQUIRING_PREV_ACADEMICS: ReadonlySet<AllowedClass> = new Set([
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

const TC_STATUS_OPTIONS: TcStatus[] = [
  "Available Now",
  "Applied – Will Submit Before Joining",
  "Not Applicable (First Admission)",
];

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

interface CbseFormProps {
  settings: SchoolSettings;
  disclosure: DisclosureInfo;
  telHref?: string;
  whatsappUrl?: string;
  paymentAccessToken?: string;
  lockedClass?: AllowedClass;
  purchaseReceipt?: UnlockedPurchaseReceipt | null;
  initialDraft?: Record<string, unknown>;
  initialDocs?: UploadedDocumentItem[];
  documentRequirements?: AdmissionDocumentRequirement[];
}

type FieldErrors = Partial<Record<string, string>>;

function displaySetting(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  if (!trimmed || trimmed.toLowerCase().includes("to be updated")) {
    return fallback;
  }
  return trimmed;
}

export function CbseAdmissionForm({
  settings,
  disclosure,
  telHref = "",
  whatsappUrl = "",
  paymentAccessToken = "",
  lockedClass,
  purchaseReceipt = null,
  initialDraft = {},
  initialDocs = [],
  documentRequirements = DEFAULT_DOCUMENT_REQUIREMENTS,
}: CbseFormProps) {
  const dStr = (k: string, fallback = "") =>
    typeof initialDraft[k] === "string" ? (initialDraft[k] as string) : fallback;
  const dBool = (k: string, fallback = false) =>
    typeof initialDraft[k] === "boolean" ? (initialDraft[k] as boolean) : fallback;

  const activeSession = settings.active_academic_session?.trim() || "2027-28";
  const admissionsOpen = settings.admissions_open !== false;
  const cutoffMonth = settings.admission_age_cutoff_month ?? 9;
  const cutoffDay = settings.admission_age_cutoff_day ?? 1;
  const sessionStartYear = Number.parseInt(activeSession.slice(0, 4), 10) || 2027;
  const cutoffLabel = `${cutoffDay} ${MONTH_NAMES[Math.max(0, Math.min(11, cutoffMonth - 1))]} ${sessionStartYear}`;

  // Section A
  const [applyingClass, setApplyingClass] = useState<AllowedClass | "">(
    lockedClass || (dStr("applying_class") as AllowedClass | "") || ""
  );
  const [studentName, setStudentName] = useState(() => dStr("student_name"));
  const [dateOfBirth, setDateOfBirth] = useState(() => dStr("date_of_birth"));
  const [gender, setGender] = useState<"Male" | "Female" | "Other" | "">(
    () => (dStr("gender") as "Male" | "Female" | "Other" | "") || ""
  );
  const [socialCategory, setSocialCategory] = useState(() => dStr("social_category"));
  const [nationality, setNationality] = useState(() => dStr("nationality", "Indian"));
  const [motherTongue, setMotherTongue] = useState(() => dStr("mother_tongue"));
  const [bloodGroup, setBloodGroup] = useState(() => dStr("blood_group"));
  const [requiresSupport, setRequiresSupport] = useState(() =>
    dBool("requires_accessibility_support")
  );
  const [supportNotes, setSupportNotes] = useState(() =>
    dStr("accessibility_support_notes")
  );

  // Section B
  const [fatherName, setFatherName] = useState(() => dStr("father_name"));
  const [fatherOccupation, setFatherOccupation] = useState(() =>
    dStr("father_occupation")
  );
  const [motherName, setMotherName] = useState(() => dStr("mother_name"));
  const [motherOccupation, setMotherOccupation] = useState(() =>
    dStr("mother_occupation")
  );
  const [guardianName, setGuardianName] = useState(() => dStr("guardian_name"));
  const [guardianRelationship, setGuardianRelationship] = useState(() =>
    dStr("guardian_relationship")
  );
  const [primaryMobile, setPrimaryMobile] = useState(() => dStr("primary_mobile"));
  const [alternateMobile, setAlternateMobile] = useState(() => dStr("alternate_mobile"));
  const [email, setEmail] = useState(() =>
    dStr("email", purchaseReceipt?.parentEmail || "")
  );
  const [addressLine, setAddressLine] = useState(() => dStr("address_line"));
  const [city, setCity] = useState(() => dStr("city", "Khordha"));
  const [stateName, setStateName] = useState(() => dStr("state", "Odisha"));
  const [pinCode, setPinCode] = useState(() => dStr("pin_code"));

  // Section C
  const [previousSchool, setPreviousSchool] = useState(() => dStr("previous_school"));
  const [previousSchoolAddress, setPreviousSchoolAddress] = useState(() =>
    dStr("previous_school_address")
  );
  const [previousSchoolRecognition, setPreviousSchoolRecognition] = useState(() =>
    dStr("previous_school_recognition")
  );
  const [previousBoard, setPreviousBoard] = useState(() => dStr("previous_board", "CBSE"));
  const [lastClassAttended, setLastClassAttended] = useState(() =>
    dStr("last_class_attended")
  );
  const [lastClassPassed, setLastClassPassed] = useState(() =>
    dStr("last_class_passed")
  );
  const [previousAcademicSession, setPreviousAcademicSession] = useState(() =>
    dStr("previous_academic_session")
  );
  const [previousResultSummary, setPreviousResultSummary] = useState(() =>
    dStr("previous_result_summary")
  );
  const [yearOfPassing, setYearOfPassing] = useState(() => dStr("year_of_passing"));
  const [tcStatus, setTcStatus] = useState<TcStatus | "">(
    () => (dStr("tc_status") as TcStatus | "") || ""
  );
  const [tcNumber, setTcNumber] = useState(() => dStr("tc_number"));
  const [tcIssueDate, setTcIssueDate] = useState(() => dStr("tc_issue_date"));
  const [transferReason, setTransferReason] = useState(() => dStr("transfer_reason"));
  const [previousBoardRegNo, setPreviousBoardRegNo] = useState(() =>
    dStr("previous_board_reg_no")
  );
  const [rule73Reason, setRule73Reason] = useState(() =>
    dStr("rule_7_3_transfer_reason")
  );
  const [rule65PostCutoff, setRule65PostCutoff] = useState(() =>
    dBool("rule_6_5_post_cutoff")
  );
  const [ageEligibilityReviewRequested, setAgeEligibilityReviewRequested] =
    useState(() => dBool("age_eligibility_review_requested"));
  const [ageEligibilityReviewNote, setAgeEligibilityReviewNote] = useState(() =>
    dStr("age_eligibility_review_note")
  );

  // Section D: Digital document uploads & age-proof legal review fallback
  const [uploadedDocs, setUploadedDocs] = useState<UploadedDocumentItem[]>(initialDocs);
  const [uploadingReqKey, setUploadingReqKey] = useState<string | null>(null);
  const [docError, setDocError] = useState("");
  const [ageProofAltRequested, setAgeProofAltRequested] = useState(() =>
    dBool("age_proof_alternative_requested")
  );
  const [ageProofAltNote, setAgeProofAltNote] = useState(() =>
    dStr("age_proof_alternative_note")
  );
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftSavedLabel, setDraftSavedLabel] = useState("");

  // Section E
  const [cbseDeclaration, setCbseDeclaration] = useState(false);
  const [dpdpConsent, setDpdpConsent] = useState(false);
  const [parentAdultConfirmed, setParentAdultConfirmed] = useState(false);
  const [mediaPublicityConsent, setMediaPublicityConsent] = useState(() =>
    dBool("media_publicity_consent")
  );
  const [honeypot, setHoneypot] = useState("");

  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLaunchingPlane, setIsLaunchingPlane] = useState(false);
  const [buttonShake, setButtonShake] = useState(false);
  const [referenceNo, setReferenceNo] = useState("");
  const [copiedRef, setCopiedRef] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");

  const idempotencyKeyRef = useRef<string>("");
  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetIdRef = useRef<string | undefined>(undefined);
  const confirmationRef = useRef<HTMLDivElement>(null);

  const classRef = useRef<HTMLSelectElement>(null);
  const studentNameRef = useRef<HTMLInputElement>(null);
  const dobRef = useRef<HTMLInputElement>(null);
  const genderRef = useRef<HTMLSelectElement>(null);
  const fatherRef = useRef<HTMLInputElement>(null);
  const mobileRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  const pinRef = useRef<HTMLInputElement>(null);
  const prevSchoolRef = useRef<HTMLInputElement>(null);
  const rule73Ref = useRef<HTMLTextAreaElement>(null);
  const cbseDeclRef = useRef<HTMLInputElement>(null);
  const dpdpRef = useRef<HTMLInputElement>(null);
  const adultRef = useRef<HTMLInputElement>(null);

  const computedAge = useMemo(
    () =>
      dateOfBirth
        ? computeAgeOnCutoffDate(
            dateOfBirth,
            sessionStartYear,
            cutoffMonth,
            cutoffDay
          )
        : null,
    [dateOfBirth, sessionStartYear, cutoffMonth, cutoffDay]
  );

  const ageNormYears = applyingClass
    ? CLASS_AGE_ADVISORY_YEARS[applyingClass]
    : null;

  const ageEligibility = useMemo(
    () =>
      evaluateClassAgeEligibility({
        applyingClass,
        dateOfBirth,
        academicSession: activeSession,
        cutoffMonth,
        cutoffDay,
      }),
    [applyingClass, dateOfBirth, activeSession, cutoffMonth, cutoffDay]
  );

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || typeof window === "undefined" || !admissionsOpen)
      return;
    let cancelled = false;

    const renderWidget = () => {
      if (
        cancelled ||
        !turnstileContainerRef.current ||
        !window.turnstile ||
        turnstileWidgetIdRef.current
      ) {
        return;
      }
      turnstileWidgetIdRef.current = window.turnstile.render(
        turnstileContainerRef.current,
        {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "light",
          callback: (token: string) => {
            setTurnstileToken(token);
            setServerError("");
          },
          "expired-callback": () => setTurnstileToken(""),
          "error-callback": () => setTurnstileToken(""),
        }
      );
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]'
      );
      if (existingScript) {
        existingScript.addEventListener("load", renderWidget);
      } else {
        const script = document.createElement("script");
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.addEventListener("load", renderWidget);
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.remove(turnstileWidgetIdRef.current);
        turnstileWidgetIdRef.current = undefined;
      }
    };
  }, [admissionsOpen, referenceNo]);

  useEffect(() => {
    if (!referenceNo || !confirmationRef.current) return;
    confirmationRef.current.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [referenceNo]);

  const triggerShake = () => {
    setButtonShake(false);
    window.requestAnimationFrame(() => {
      setButtonShake(true);
      window.setTimeout(() => setButtonShake(false), 380);
    });
  };

  const clearErr = (key: string) => {
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const validateAll = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!applyingClass) {
      next.applyingClass = "Select class from Pre-Nursery to Class X.";
    }
    if (studentName.trim().length < 2) {
      next.studentName = "Enter student's full name.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
      next.dateOfBirth = "Enter student's Date of Birth.";
    } else if (ageEligibility.status === "ineligible") {
      next.dateOfBirth = ageEligibility.message;
    } else if (
      ageEligibility.status === "borderline" &&
      (!ageEligibilityReviewRequested ||
        ageEligibilityReviewNote.trim().length < 5)
    ) {
      next.ageEligibilityReview =
        "Check the manual age-eligibility review request and provide a brief reason.";
    }
    if (!gender) {
      next.gender = "Select gender.";
    }

    const hasFather = fatherName.trim().length >= 2;
    const hasMother = motherName.trim().length >= 2;
    const hasGuardian =
      guardianName.trim().length >= 2 &&
      guardianRelationship.trim().length >= 2;

    if (guardianName.trim().length >= 2 && guardianRelationship.trim().length < 2) {
      next.guardianRelationship =
        "Specify the lawful guardian's relationship to the student.";
    }

    if (!hasFather && !hasMother && !hasGuardian) {
      next.parentOrGuardian =
        "Provide Father's name, Mother's name, or a Lawful Guardian with relationship.";
    }

    const cleanedMobile = primaryMobile.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(cleanedMobile)) {
      next.primaryMobile = "Enter a valid 10-digit Indian mobile number.";
    }
    if (
      alternateMobile.trim() &&
      !/^[6-9]\d{9}$/.test(alternateMobile.replace(/\D/g, ""))
    ) {
      next.alternateMobile = "Alternate mobile must be 10 digits.";
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Enter a valid email address or leave blank.";
    }
    if (addressLine.trim().length < 5) {
      next.addressLine = "Enter complete residential address.";
    }
    if (!/^[1-9]\d{5}$/.test(pinCode.trim())) {
      next.pinCode = "Enter a valid 6-digit PIN code.";
    }

    if (
      applyingClass &&
      CLASSES_REQUIRING_PREV_ACADEMICS.has(applyingClass)
    ) {
      if (previousSchool.trim().length < 2) {
        next.previousSchool =
          "Previous school name is required for Classes II–X.";
      }
      if (!lastClassAttended.trim()) {
        next.lastClassAttended = "Last class attended is required.";
      }
      if (!tcStatus) {
        next.tcStatus = "Select Transfer Certificate (TC) status.";
      }
    }

    if (applyingClass === "Class X") {
      if (previousBoardRegNo.trim().length < 3) {
        next.previousBoardRegNo =
          "Enter the student's Class IX CBSE / Board Registration Number for Rule 7.3 verification.";
      }
      if (rule73Reason.trim().length < 5) {
        next.rule73Reason =
          "Specify transfer/relocation reason for Class X Principal eligibility review (CBSE Rule 7.3).";
      }
    }

    if (!cbseDeclaration) {
      next.cbseDeclaration = "Confirm the truthfulness declaration.";
    }
    if (!dpdpConsent) {
      next.dpdpConsent = "Confirm DPDP Act parental/guardian consent.";
    }
    if (!parentAdultConfirmed) {
      next.parentAdultConfirmed =
        "Confirm you are an adult (18+) parent or lawful guardian.";
    }
    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");

    const next = validateAll();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      triggerShake();
      if (next.applyingClass) classRef.current?.focus();
      else if (next.studentName) studentNameRef.current?.focus();
      else if (next.dateOfBirth) dobRef.current?.focus();
      else if (next.gender) genderRef.current?.focus();
      else if (next.parentOrGuardian) fatherRef.current?.focus();
      else if (next.primaryMobile) mobileRef.current?.focus();
      else if (next.addressLine) addressRef.current?.focus();
      else if (next.pinCode) pinRef.current?.focus();
      else if (next.previousSchool) prevSchoolRef.current?.focus();
      else if (next.rule73Reason) rule73Ref.current?.focus();
      else if (next.cbseDeclaration) cbseDeclRef.current?.focus();
      else if (next.dpdpConsent) dpdpRef.current?.focus();
      else if (next.parentAdultConfirmed) adultRef.current?.focus();
      return;
    }

    const applicableReqs = documentRequirements.filter(
      (r) =>
        r.is_active &&
        (!applyingClass || r.applicable_classes.includes(applyingClass))
    );

    if (purchaseReceipt) {
      const missingDocs = applicableReqs.filter((req) => {
        if (!req.is_required) return false;
        const hasDoc = uploadedDocs.some(
          (d) => d.requirement_key === req.requirement_key
        );
        if (hasDoc) return false;
        if (req.allow_manual_review_alternative && ageProofAltRequested) {
          return false;
        }
        return true;
      });
      if (missingDocs.length > 0) {
        triggerShake();
        setDocError(
          `Please upload all required documents in Section D: ${missingDocs
            .map((m) => m.label)
            .join(", ")}.`
        );
        setServerError(
          "Please upload all required documents in Section D before submitting."
        );
        return;
      }
    }

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      triggerShake();
      setServerError(
        "Please complete the human verification check before submitting."
      );
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `adm-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    }

    setIsLaunchingPlane(true);
    window.setTimeout(() => setIsLaunchingPlane(false), 450);
    setIsSubmitting(true);

    try {
      const searchParams =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search)
          : null;

      const res = await fetch("/api/admissions/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          academic_session: activeSession,
          applying_class: applyingClass,
          student_name: studentName.trim(),
          date_of_birth: dateOfBirth,
          gender,
          social_category: socialCategory,
          nationality: nationality.trim() || "Indian",
          mother_tongue: motherTongue.trim(),
          blood_group: bloodGroup.trim(),
          requires_accessibility_support: requiresSupport,
          accessibility_support_notes: requiresSupport
            ? supportNotes.trim()
            : "",
          father_name: fatherName.trim(),
          father_occupation: fatherOccupation.trim(),
          mother_name: motherName.trim(),
          mother_occupation: motherOccupation.trim(),
          guardian_name: guardianName.trim(),
          guardian_relationship: guardianRelationship.trim(),
          primary_mobile: primaryMobile.replace(/\D/g, ""),
          alternate_mobile: alternateMobile.replace(/\D/g, ""),
          email: email.trim(),
          address_line: addressLine.trim(),
          city: city.trim() || "Khordha",
          state: stateName.trim() || "Odisha",
          pin_code: pinCode.trim(),
          previous_school: previousSchool.trim(),
          previous_school_address: previousSchoolAddress.trim(),
          previous_school_recognition: previousSchoolRecognition.trim(),
          previous_board: previousBoard.trim(),
          last_class_attended: lastClassAttended.trim(),
          last_class_passed: lastClassPassed.trim(),
          previous_academic_session: previousAcademicSession.trim(),
          previous_result_summary: previousResultSummary.trim(),
          year_of_passing: yearOfPassing.trim(),
          tc_status: tcStatus,
          tc_number: tcNumber.trim(),
          tc_issue_date: tcIssueDate.trim(),
          transfer_reason: transferReason.trim(),
          previous_board_reg_no: previousBoardRegNo.trim(),
          rule_7_3_transfer_reason: rule73Reason.trim(),
          rule_6_5_post_cutoff: rule65PostCutoff,
          age_eligibility_review_requested: ageEligibilityReviewRequested,
          age_eligibility_review_note: ageEligibilityReviewRequested
            ? ageEligibilityReviewNote.trim()
            : "",
          age_proof_alternative_requested: ageProofAltRequested,
          age_proof_alternative_note: ageProofAltRequested
            ? ageProofAltNote.trim()
            : "",
          cbse_declaration: cbseDeclaration,
          dpdp_consent: dpdpConsent,
          parent_adult_confirmed: parentAdultConfirmed,
          media_publicity_consent: mediaPublicityConsent,
          payment_access_token: paymentAccessToken,
          website_url: honeypot,
          turnstile_token: turnstileToken,
          idempotency_key: idempotencyKeyRef.current,
          utm_source: searchParams?.get("utm_source") || "",
          utm_medium: searchParams?.get("utm_medium") || "",
          utm_campaign: searchParams?.get("utm_campaign") || "",
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        referenceNo?: string;
        error?: string;
      } | null;

      if (!res.ok || !data?.referenceNo) {
        triggerShake();
        setServerError(
          data?.error ||
            "Unable to submit admission application right now. Please try again."
        );
        if (TURNSTILE_SITE_KEY && turnstileWidgetIdRef.current && window.turnstile) {
          setTurnstileToken("");
          window.turnstile.reset(turnstileWidgetIdRef.current);
        }
        return;
      }

      setReferenceNo(data.referenceNo);
      idempotencyKeyRef.current = "";
    } catch {
      triggerShake();
      setServerError(
        "Network error while submitting your application. Please try again."
      );
    } finally {
      setIsSubmitting(false);
      setIsLaunchingPlane(false);
    }
  };

  const handleReset = () => {
    setApplyingClass("");
    setStudentName("");
    setDateOfBirth("");
    setGender("");
    setSocialCategory("");
    setNationality("Indian");
    setMotherTongue("");
    setBloodGroup("");
    setRequiresSupport(false);
    setSupportNotes("");
    setFatherName("");
    setFatherOccupation("");
    setMotherName("");
    setMotherOccupation("");
    setGuardianName("");
    setGuardianRelationship("");
    setPrimaryMobile("");
    setAlternateMobile("");
    setEmail("");
    setAddressLine("");
    setCity("Khordha");
    setStateName("Odisha");
    setPinCode("");
    setPreviousSchool("");
    setPreviousSchoolAddress("");
    setPreviousSchoolRecognition("");
    setPreviousBoard("CBSE");
    setLastClassAttended("");
    setLastClassPassed("");
    setPreviousAcademicSession("");
    setPreviousResultSummary("");
    setYearOfPassing("");
    setTcStatus("");
    setTcNumber("");
    setTcIssueDate("");
    setTransferReason("");
    setPreviousBoardRegNo("");
    setRule73Reason("");
    setRule65PostCutoff(false);
    setAgeEligibilityReviewRequested(false);
    setAgeEligibilityReviewNote("");
    setCbseDeclaration(false);
    setDpdpConsent(false);
    setParentAdultConfirmed(false);
    setMediaPublicityConsent(false);
    setHoneypot("");
    setErrors({});
    setServerError("");
    setReferenceNo("");
    setCopiedRef(false);
    idempotencyKeyRef.current = "";
    if (TURNSTILE_SITE_KEY && turnstileWidgetIdRef.current && window.turnstile) {
      setTurnstileToken("");
      window.turnstile.reset(turnstileWidgetIdRef.current);
    }
  };

  const applicableRequirements = useMemo(
    () =>
      documentRequirements.filter(
        (r) =>
          r.is_active &&
          (!applyingClass || r.applicable_classes.includes(applyingClass))
      ),
    [documentRequirements, applyingClass]
  );

  const handleSaveDraft = async () => {
    if (!purchaseReceipt) return;
    setSavingDraft(true);
    setDocError("");
    try {
      const res = await fetch("/api/admissions/draft", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          applying_class: applyingClass,
          student_name: studentName,
          date_of_birth: dateOfBirth,
          gender,
          social_category: socialCategory,
          nationality,
          mother_tongue: motherTongue,
          blood_group: bloodGroup,
          requires_accessibility_support: requiresSupport,
          accessibility_support_notes: supportNotes,
          father_name: fatherName,
          father_occupation: fatherOccupation,
          mother_name: motherName,
          mother_occupation: motherOccupation,
          guardian_name: guardianName,
          guardian_relationship: guardianRelationship,
          primary_mobile: primaryMobile,
          alternate_mobile: alternateMobile,
          email,
          address_line: addressLine,
          city,
          state: stateName,
          pin_code: pinCode,
          previous_school: previousSchool,
          previous_school_address: previousSchoolAddress,
          previous_school_recognition: previousSchoolRecognition,
          previous_board: previousBoard,
          last_class_attended: lastClassAttended,
          last_class_passed: lastClassPassed,
          previous_academic_session: previousAcademicSession,
          previous_result_summary: previousResultSummary,
          year_of_passing: yearOfPassing,
          tc_status: tcStatus,
          tc_number: tcNumber,
          tc_issue_date: tcIssueDate,
          transfer_reason: transferReason,
          previous_board_reg_no: previousBoardRegNo,
          rule_7_3_transfer_reason: rule73Reason,
          rule_6_5_post_cutoff: rule65PostCutoff,
          age_eligibility_review_requested: ageEligibilityReviewRequested,
          age_eligibility_review_note: ageEligibilityReviewNote,
          age_proof_alternative_requested: ageProofAltRequested,
          age_proof_alternative_note: ageProofAltNote,
          media_publicity_consent: mediaPublicityConsent,
        }),
      });
      if (res.ok) {
        setDraftSavedLabel(`Draft saved at ${new Date().toLocaleTimeString()}`);
      } else {
        setDocError("Unable to save draft right now.");
      }
    } catch {
      setDocError("Network error while saving draft.");
    } finally {
      setSavingDraft(false);
    }
  };

  const handleDocUpload = async (
    reqItem: AdmissionDocumentRequirement,
    file: File | undefined
  ) => {
    if (!file) return;
    setDocError("");
    setUploadingReqKey(reqItem.requirement_key);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("requirement_key", reqItem.requirement_key);
      fd.append("document_type", reqItem.document_type);
      const res = await fetch("/api/admissions/documents", {
        method: "POST",
        credentials: "same-origin",
        body: fd,
      });
      const json = (await res.json().catch(() => null)) as {
        document?: UploadedDocumentItem;
        error?: string;
      } | null;
      if (!res.ok || !json?.document) {
        setDocError(json?.error || "Failed to upload document.");
        return;
      }
      setUploadedDocs((prev) => [
        ...prev.filter((d) => d.requirement_key !== reqItem.requirement_key),
        json.document!,
      ]);
    } catch {
      setDocError("Network error uploading document.");
    } finally {
      setUploadingReqKey(null);
    }
  };

  const handleDocRemove = async (docId: string) => {
    setDocError("");
    try {
      const res = await fetch(`/api/admissions/documents/${encodeURIComponent(docId)}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (res.ok) {
        setUploadedDocs((prev) => prev.filter((d) => d.id !== docId));
      } else {
        const json = (await res.json().catch(() => null)) as { error?: string } | null;
        setDocError(json?.error || "Unable to remove document.");
      }
    } catch {
      setDocError("Network error removing document.");
    }
  };

  const triggerTextDownload = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadDocumentChecklist = () => {
    const rows = applicableRequirements.map((req) => {
      const doc = uploadedDocs.find((d) => d.requirement_key === req.requirement_key);
      const uploadStatus = doc
        ? `Uploaded (${doc.original_file_name})`
        : req.allow_manual_review_alternative && ageProofAltRequested
          ? "Office Manual Review Requested"
          : req.is_required
            ? "Pending"
            : "Optional (Not Uploaded)";
      return `- ${req.label}\n  Upload Status: ${uploadStatus}\n  Original Document to Bring: Original ${req.label}\n  Physical Verification Status: Physical Verification Pending`;
    });
    const text = [
      `SIGMA PUBLIC SCHOOL, KHORDHA, ODISHA`,
      `DOCUMENT CHECKLIST & ORIGINAL VERIFICATION SLIP`,
      `Application Reference: ${referenceNo}`,
      `Academic Session: ${activeSession} | Class: ${applyingClass}`,
      `Student Name: ${studentName.toUpperCase()}`,
      `Status: Submitted — Physical Verification Pending`,
      ``,
      ...rows,
      ``,
      PHYSICAL_VERIFICATION_PENDING_NOTICE,
    ].join("\n");
    triggerTextDownload(`${referenceNo || "sigma"}-document-checklist.txt`, text);
  };

  const downloadSubmittedSummary = () => {
    const text = [
      `SIGMA PUBLIC SCHOOL, KHORDHA, ODISHA`,
      `ONLINE ADMISSION FORM SUBMITTED — ORIGINAL DOCUMENTS VERIFICATION PENDING`,
      `Application Reference: ${referenceNo}`,
      `Academic Session: ${activeSession}`,
      `Class Seeking Admission: ${applyingClass}`,
      `Student Name: ${studentName.toUpperCase()}`,
      `Date of Birth: ${dateOfBirth} | Gender: ${gender}`,
      `Father: ${fatherName || "—"} | Mother: ${motherName || "—"}`,
      `Guardian: ${guardianName || "—"}`,
      `Primary Mobile: +91 ${primaryMobile} | Email: ${email || "—"}`,
      `Address: ${addressLine}, ${city}, ${stateName} - ${pinCode}`,
      ``,
      `Physical Verification Status: Physical Verification Pending`,
      `Admission Decision Status: Not Decided (Pending School Office Verification & Review)`,
      ``,
      PHYSICAL_VERIFICATION_PENDING_NOTICE,
    ].join("\n");
    triggerTextDownload(`${referenceNo || "sigma"}-submitted-application.txt`, text);
  };

  const handleCopyRef = async () => {
    if (!referenceNo || typeof navigator === "undefined" || !navigator.clipboard)
      return;
    try {
      await navigator.clipboard.writeText(referenceNo);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const showSectionC =
    applyingClass !== "" && CLASSES_SHOWING_PREV_ACADEMICS.has(applyingClass);
  const requireSectionC =
    applyingClass !== "" && CLASSES_REQUIRING_PREV_ACADEMICS.has(applyingClass);
  const isClassNineOrTen =
    applyingClass === "Class IX" || applyingClass === "Class X";
  const isClassTen = applyingClass === "Class X";

  const schoolName = displaySetting(settings.school_name, "Sigma Public School");
  const affiliationNo = displaySetting(
    disclosure.affiliation_no,
    "To be updated by School Office"
  );
  const schoolCode = displaySetting(
    disclosure.school_code,
    "To be updated by School Office"
  );

  const singlePagePrintProps = {
    schoolName,
    logoUrl: settings.logo_url || "/school-assets/logo.jpg",
    establishedYear: settings.established_year || 1994,
    addressLine: settings.address_line,
    affiliationNo,
    schoolCode,
    activeSession,
    applyingClass,
    studentName,
    dateOfBirth,
    gender,
    socialCategory,
    nationality,
    motherTongue,
    bloodGroup,
    requiresSupport,
    fatherName,
    fatherOccupation,
    motherName,
    motherOccupation,
    guardianName,
    guardianRelationship,
    primaryMobile,
    alternateMobile,
    email,
    address: addressLine,
    city,
    stateName,
    pinCode,
    previousSchool,
    previousSchoolAddress,
    previousSchoolRecognition,
    previousBoard,
    lastClassAttended,
    lastClassPassed,
    previousAcademicSession,
    previousResultSummary,
    yearOfPassing,
    tcStatus,
    tcNumber,
    tcIssueDate,
    transferReason,
    previousBoardRegNo,
    rule73Reason,
    mediaPublicityConsent,
    documentRequirements: applicableRequirements,
  };

  // Admissions Closed Banner (when toggled off in school_settings)
  if (!admissionsOpen) {
    return (
      <div className="rounded-2xl border-2 border-[#B3AA96] bg-[#FAF8F4] p-6 text-center space-y-4">
        <AlertTriangle
          className="mx-auto h-8 w-8 text-amber-700"
          aria-hidden="true"
        />
        <h3 className="font-heading text-xl font-bold text-[#102B52]">
          Online Admissions Currently Closed (Session {activeSession})
        </h3>
        <p className="mx-auto max-w-xl text-sm text-[#2B384A]">
          {settings.admissions_closed_message ||
            "Online admissions for the current session are closed. Please contact the School Office in Khordha."}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {telHref && (
            <a
              href={telHref}
              className="sps-btn inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1D4F91]"
            >
              <Phone className="h-4 w-4 text-[#D9A441]" aria-hidden="true" />
              <span>Call School Office</span>
            </a>
          )}
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sps-btn inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-600"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>WhatsApp Office</span>
            </a>
          )}
        </div>
      </div>
    );
  }

  // Confirmation View + Filled A4 Print Sheet
  if (referenceNo) {
    const whatsappText = encodeURIComponent(
      `Hello Sigma Public School Office, I have submitted the Admission Application Form (Ref: ${referenceNo}) for ${studentName.trim()} (${applyingClass}, Session ${activeSession}).`
    );
    const whatsappHref = whatsappUrl ? `${whatsappUrl}?text=${whatsappText}` : "";

    return (
      <div ref={confirmationRef} className="scroll-mt-28 space-y-6">
        <div
          role="status"
          aria-live="polite"
          className="no-print animate-fade-up rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-5 sm:p-8"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="animate-success-pop mt-0.5 h-7 w-7 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1 space-y-3">
              <h3 className="font-heading text-xl font-bold text-emerald-950">
                Online Admission Form Submitted — Physical Verification Pending
              </h3>
              <p className="text-sm text-emerald-900">
                Your application for <strong>{studentName.trim()}</strong> (
                <strong>{applyingClass}</strong>, Session {activeSession}) has been
                submitted to Sigma Public School, Khordha.{" "}
                <strong>{PHYSICAL_VERIFICATION_PENDING_NOTICE}</strong>
              </p>

              <p className="rounded-xl border border-[#D9A441]/60 bg-[#FAF8F4] p-3 text-xs text-[#2B384A]">
                Complete the online admission application form and submit the required document copies. The School Office will contact you regarding the next steps. Please bring the corresponding original documents to the school for physical verification.
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-xl border border-emerald-300 bg-[#FAF8F4] px-4 py-2 font-mono text-base font-bold text-[#102B52] break-all">
                  {referenceNo}
                </span>
                <button
                  type="button"
                  onClick={handleCopyRef}
                  className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#9E947E] bg-[#FAF8F4] px-3.5 py-2 text-xs font-bold text-[#102B52] hover:bg-[#E4DDD0] cursor-pointer"
                >
                  {copiedRef ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-700 animate-success-pop" />
                      <span className="text-emerald-800">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy Reference</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="sps-btn sps-btn-primary inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#102B52] px-4 py-2 text-xs font-bold text-white hover:bg-[#1D4F91] cursor-pointer"
                >
                  <Printer className="h-4 w-4 text-[#D9A441]" />
                  <span>Print Admission Form</span>
                </button>
                <button
                  type="button"
                  onClick={downloadSubmittedSummary}
                  className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#9E947E] bg-[#FAF8F4] px-3.5 py-2 text-xs font-bold text-[#102B52] hover:bg-[#E4DDD0] cursor-pointer"
                >
                  <Download className="h-4 w-4 text-[#1D4F91]" />
                  <span>Download Submitted Application</span>
                </button>
                <button
                  type="button"
                  onClick={downloadDocumentChecklist}
                  className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#9E947E] bg-[#FAF8F4] px-3.5 py-2 text-xs font-bold text-[#102B52] hover:bg-[#E4DDD0] cursor-pointer"
                >
                  <FileText className="h-4 w-4 text-[#1D4F91]" />
                  <span>Download Document Checklist</span>
                </button>
              </div>

              {isClassTen && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                  <strong>CBSE Rule 7.3 — Manual Principal Review:</strong> Your
                  Class X application is marked{" "}
                  <strong>Pending Principal Eligibility Review</strong>. Please bring
                  Class IX pass/registration documents &amp; transfer proof to the
                  Khordha School Office.
                </div>
              )}

              {email.trim() && (
                <div className="flex items-center gap-2 rounded-xl border border-[#D9A441]/60 bg-[#FAF8F4] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#102B52]">
                  <MailCheck className="h-4 w-4 shrink-0 text-[#1D4F91]" />
                  <span>
                    Confirmation email queued for{" "}
                    <span className="underline decoration-[#D9A441]">
                      {email.trim()}
                    </span>
                    .
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-2.5 pt-2">
                {telHref && (
                  <a
                    href={telHref}
                    className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#9E947E] bg-[#FAF8F4] px-4 py-2 text-xs font-bold text-[#102B52] hover:bg-[#E4DDD0]"
                  >
                    <Phone className="h-4 w-4 text-[#1D4F91]" />
                    <span>Call School Office</span>
                  </a>
                )}
                {whatsappHref && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-600"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>WhatsApp Office</span>
                  </a>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleReset}
                  className="min-h-11"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Submit Another Application</span>
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Single-Page A4 Print Sheet */}
        <SinglePageA4PrintForm {...singlePagePrintProps} referenceNo={referenceNo} />

        {/* Screen-only Filled Summary Sheet */}
        <div className="no-print rounded-xl border-2 border-[#102B52] bg-white p-5 sm:p-6 text-[#1E2A3A] space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#102B52] pb-4">
            <div className="flex items-center gap-3">
              <Image
                src={settings.logo_url || "/school-assets/logo.jpg"}
                alt={`${schoolName} Crest`}
                width={56}
                height={56}
                className="h-14 w-14 rounded-lg border border-[#B3AA96] object-contain"
              />
              <div>
                <h4 className="font-heading text-lg font-bold text-[#102B52]">
                  {schoolName.toUpperCase()}
                </h4>
                <p className="text-xs text-[#2B384A]">
                  {settings.address_line} • Tel: {settings.phone}
                </p>
                <p className="text-[11px] font-semibold text-[#1D4F91]">
                  Affiliation No: {affiliationNo} • School Code: {schoolCode}
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase text-[#4A586E]">
                Application Reference
              </div>
              <div className="font-mono text-sm font-bold text-[#102B52]">
                {referenceNo}
              </div>
              <div className="mt-1 inline-block border border-dashed border-[#102B52] px-3 py-4 text-[10px] text-[#4A586E]">
                Passport Photo (3.5×4.5 cm)
              </div>
            </div>
          </div>

          <div className="text-center font-heading text-xs font-bold uppercase tracking-wider text-[#102B52]">
            Online Admission Form Submitted – Original Documents Verification Pending (Session {activeSession})
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs border border-[#CBD5E1] p-3 rounded-lg">
            <div><strong>Class Seeking Admission:</strong> {applyingClass}</div>
            <div><strong>Student Name:</strong> {studentName.toUpperCase()}</div>
            <div><strong>Date of Birth:</strong> {dateOfBirth}</div>
            <div><strong>Gender / Nationality:</strong> {gender} / {nationality}</div>
            <div><strong>Father&apos;s Name:</strong> {fatherName || "—"}</div>
            <div><strong>Mother&apos;s Name:</strong> {motherName || "—"}</div>
            {guardianName && (
              <div className="sm:col-span-2">
                <strong>Lawful Guardian:</strong> {guardianName} ({guardianRelationship})
              </div>
            )}
            <div><strong>Primary Mobile:</strong> +91 {primaryMobile}</div>
            <div><strong>Email:</strong> {email || "—"}</div>
            <div className="sm:col-span-2">
              <strong>Address:</strong> {addressLine}, {city}, {stateName} — {pinCode}
            </div>
            {showSectionC && (
              <>
                <div><strong>Previous School:</strong> {previousSchool || "—"}</div>
                <div><strong>TC Status:</strong> {tcStatus || "—"}</div>
              </>
            )}
          </div>

          <div className="rounded-lg border border-[#CBD5E1] p-3 text-xs space-y-2">
            <div className="font-bold uppercase text-[#102B52]">
              Document Checklist (Bring Originals to School Office)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-[#CBD5E1] text-[#4A586E]">
                  <th className="py-1 pr-2">Required Document</th>
                  <th className="py-1 pr-2">Uploaded Copy</th>
                  <th className="py-1 pr-2">Original to Bring</th>
                  <th className="py-1">Verification Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {applicableRequirements.map((req) => {
                  const doc = uploadedDocs.find(
                    (d) => d.requirement_key === req.requirement_key
                  );
                  return (
                    <tr key={req.requirement_key}>
                      <td className="py-1 pr-2 font-medium">{req.label}</td>
                      <td className="py-1 pr-2">
                        {doc
                          ? doc.original_file_name
                          : req.allow_manual_review_alternative && ageProofAltRequested
                            ? "Office Manual Review Requested"
                            : "—"}
                      </td>
                      <td className="py-1 pr-2">Original {req.label}</td>
                      <td className="py-1 font-semibold text-amber-800">
                        Physical Verification Pending
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              </table>
            </div>
          </div>

          <p className="text-[11px] text-[#4A586E] border border-[#CBD5E1] rounded p-2">
            {PHYSICAL_VERIFICATION_PENDING_NOTICE}
          </p>

          <div className="grid grid-cols-2 gap-4 pt-6 text-xs">
            <div className="border-t border-[#475569] pt-2">
              <strong>Parent / Lawful Guardian Signature &amp; Date</strong>
            </div>
            <div className="border border-[#94A3B8] p-2.5 rounded">
              <p className="font-bold text-[10px] uppercase text-[#102B52]">
                For Office Use Only
              </p>
              <p className="mt-1 text-[11px]">
                Docs Verified By: ______________ Class Allotted: _______
              </p>
              <p className="mt-3 text-[11px]">
                Principal Signature &amp; School Seal: ____________________
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
    <SinglePageA4PrintForm {...singlePagePrintProps} />
    <form
      onSubmit={handleSubmit}
      noValidate
      className="no-print space-y-6 text-[#1E2A3A]"
      aria-label="Sigma Public School Admission Application Form"
    >
      {/* Hidden Spam Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="adm_website_url">Leave empty</label>
        <input
          id="adm_website_url"
          name="website_url"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      {/* Official Letterhead Block */}
      <div className="cbse-print-section relative overflow-hidden rounded-2xl border-2 border-[#102B52] bg-[#FAF8F4] p-4 sm:p-6 shadow-xs print:rounded-none print:shadow-none">
        <div className="h-1.5 w-full rounded-full bg-gradient-to-r from-[#102B52] via-[#D9A441] to-[#102B52] mb-4" />
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#B3AA96] pb-4">
          <div className="flex items-start gap-4 min-w-0">
            <Image
              src={settings.logo_url || "/school-assets/logo.jpg"}
              alt={`${schoolName} Logo`}
              width={80}
              height={80}
              className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-xl border-2 border-[#D9A441] bg-white object-contain p-1 shadow-xs"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4F91]">
                Est. {settings.established_year || 1994} • Pre-Nursery to Class X
              </p>
              <h3 className="font-heading text-lg sm:text-2xl font-bold text-[#102B52] break-words">
                {schoolName.toUpperCase()}
              </h3>
              <p className="text-xs text-[#2B384A] break-words">
                {settings.address_line}
              </p>
              <p className="mt-0.5 text-xs text-[#2B384A]">
                Affiliation No: <strong>{affiliationNo}</strong> • School Code:{" "}
                <strong>{schoolCode}</strong>
              </p>
            </div>
          </div>

          <div className="hidden sm:flex print:flex shrink-0 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#9E947E] bg-white px-3 py-3 text-center w-[124px] h-[148px]">
            <span className="text-[10px] font-bold uppercase text-[#102B52] leading-tight">
              Affix Student Passport Photo
            </span>
            <span className="mt-1 text-[10px] text-[#4A586E]">3.5 cm × 4.5 cm</span>
            <span className="mt-1 text-[9px] text-[#4A586E]">
              (For Office Printout)
            </span>
          </div>
        </div>

        <div className="mt-3 rounded-xl bg-[#102B52] px-4 py-2.5 text-center text-white">
          <p className="font-heading text-xs sm:text-sm font-bold tracking-wide">
            Sigma Public School Admission Application Form — CBSE and applicable Odisha requirements aligned
          </p>
          <p className="text-[11px] text-[#E8C57B] font-semibold">
            Academic Session: {activeSession}
          </p>
        </div>

        {/* Printable Office-Use Metadata Strip */}
        <div className="hidden print:grid print:grid-cols-3 gap-3 mt-3 rounded-lg border border-[#B3AA96] bg-white px-3 py-2 text-[11px] text-[#102B52]">
          <div>
            <strong>Form No (Office Use):</strong> __________________
          </div>
          <div>
            <strong>Class Applied:</strong> {applyingClass || "_____________"}
          </div>
          <div>
            <strong>Date Received:</strong> ____ / ____ / 20____
          </div>
        </div>

        {/* Corrected RTE Act, 2009 Section 13 Notice */}
        <div className="mt-3 rounded-xl border border-[#D9A441]/70 bg-[#EFECE4] px-3.5 py-2.5 text-xs leading-relaxed text-[#1E2A3A]">
          <strong className="text-[#102B52]">RTE Act, 2009 (Section 13) Notice:</strong>{" "}
          In accordance with Section 13 of the Right of Children to Free and Compulsory Education (RTE) Act, 2009, no school or person shall, while admitting a child, collect any <strong>capitation fee</strong> or subject the child or their parents/guardian to any <strong>screening procedure</strong>.{" "}
          <span className="text-[#2B384A]">
            For any fee or admission-office enquiries, please contact the School Office directly.
          </span>
        </div>
      </div>

      {/* SECTION A */}
      <section className="cbse-print-block rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] overflow-hidden">
        <div className="bg-[#102B52] px-4 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wide text-white">
          Section A — Admission &amp; Student Particulars
        </div>
        <div className="p-4 sm:p-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label
                htmlFor="adm_session"
                className="block text-xs font-bold text-[#102B52]"
              >
                Academic Session
              </label>
              <input
                id="adm_session"
                type="text"
                readOnly
                value={activeSession}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#B3AA96] bg-[#EFECE4] px-3 py-2 text-base sm:text-sm font-semibold text-[#102B52]"
              />
            </div>

            <div>
              <label
                htmlFor="adm_class"
                className="block text-xs font-bold text-[#102B52]"
              >
                Class Seeking Admission <span className="text-red-600">*</span>
              </label>
              <select
                ref={classRef}
                id="adm_class"
                value={applyingClass}
                disabled={Boolean(lockedClass)}
                onChange={(e) => {
                  setApplyingClass(e.target.value as AllowedClass | "");
                  clearErr("applyingClass");
                }}
                aria-invalid={Boolean(errors.applyingClass)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm font-medium text-[#1E2A3A]"
              >
                <option value="">Select Class (Pre-Nursery – Class X)</option>
                {ALLOWED_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
              {errors.applyingClass && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {errors.applyingClass}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="adm_gender"
                className="block text-xs font-bold text-[#102B52]"
              >
                Gender <span className="text-red-600">*</span>
              </label>
              <select
                ref={genderRef}
                id="adm_gender"
                value={gender}
                onChange={(e) => {
                  setGender(
                    e.target.value as "Male" | "Female" | "Other" | ""
                  );
                  clearErr("gender");
                }}
                aria-invalid={Boolean(errors.gender)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
              {errors.gender && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {errors.gender}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="adm_student_name"
                className="block text-xs font-bold text-[#102B52]"
              >
                Student&apos;s Full Name (as per Birth Certificate / TC){" "}
                <span className="text-red-600">*</span>
              </label>
              <input
                ref={studentNameRef}
                id="adm_student_name"
                type="text"
                autoComplete="name"
                maxLength={120}
                value={studentName}
                onChange={(e) => {
                  setStudentName(e.target.value);
                  clearErr("studentName");
                }}
                aria-invalid={Boolean(errors.studentName)}
                placeholder="IN BLOCK LETTERS"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm uppercase"
              />
              {errors.studentName && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {errors.studentName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="adm_dob"
                className="block text-xs font-bold text-[#102B52]"
              >
                Date of Birth <span className="text-red-600">*</span>
              </label>
              <input
                ref={dobRef}
                id="adm_dob"
                type="date"
                value={dateOfBirth}
                onChange={(e) => {
                  setDateOfBirth(e.target.value);
                  clearErr("dateOfBirth");
                }}
                aria-invalid={Boolean(errors.dateOfBirth)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
              {computedAge && (
                <div className="mt-1.5 space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#1D4F91]">
                    Age as of {cutoffLabel}:{" "}
                    <strong>
                      {computedAge.years} yrs {computedAge.months} mos
                    </strong>
                    {ageNormYears !== null &&
                      ` (Guideline for ${applyingClass}: ${ageEligibility.expectedBandLabel})`}
                  </p>
                  {ageEligibility.status === "eligible" && (
                    <p className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Meets indicative age range for {applyingClass}</span>
                    </p>
                  )}
                  {ageEligibility.status === "borderline" && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-[11px] text-amber-950 space-y-2">
                      <p className="font-semibold">{ageEligibility.message}</p>
                      <label className="flex items-start gap-2 cursor-pointer font-semibold">
                        <input
                          type="checkbox"
                          checked={ageEligibilityReviewRequested}
                          onChange={(e) => {
                            setAgeEligibilityReviewRequested(e.target.checked);
                            clearErr("ageEligibilityReview");
                          }}
                          className="mt-0.5 h-4 w-4 rounded border-amber-700"
                        />
                        <span>
                          Request School Office manual age-eligibility review
                        </span>
                      </label>
                      {ageEligibilityReviewRequested && (
                        <input
                          type="text"
                          maxLength={400}
                          value={ageEligibilityReviewNote}
                          onChange={(e) => {
                            setAgeEligibilityReviewNote(e.target.value);
                            clearErr("ageEligibilityReview");
                          }}
                          placeholder="Reason for age-eligibility exception review..."
                          aria-label="Reason for manual age-eligibility review"
                          className="min-h-10 w-full rounded-lg border border-amber-400 bg-white px-2.5 py-1.5 text-xs"
                        />
                      )}
                      {errors.ageEligibilityReview && (
                        <p className="font-medium text-red-700">
                          {errors.ageEligibilityReview}
                        </p>
                      )}
                    </div>
                  )}
                  {ageEligibility.status === "ineligible" && (
                    <p className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-800">
                      {ageEligibility.message}
                    </p>
                  )}
                </div>
              )}
              {errors.dateOfBirth && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {errors.dateOfBirth}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="adm_category"
                className="block text-xs font-bold text-[#102B52]"
              >
                Category (Optional)
              </label>
              <select
                id="adm_category"
                value={socialCategory}
                onChange={(e) => setSocialCategory(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              >
                <option value="">Prefer not to say</option>
                <option value="General">General</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
                <option value="OBC">OBC</option>
                <option value="EWS">EWS</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="adm_nationality"
                className="block text-xs font-bold text-[#102B52]"
              >
                Nationality
              </label>
              <input
                id="adm_nationality"
                type="text"
                maxLength={60}
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="adm_tongue"
                className="block text-xs font-bold text-[#102B52]"
              >
                Mother Tongue (Optional)
              </label>
              <input
                id="adm_tongue"
                type="text"
                maxLength={60}
                value={motherTongue}
                onChange={(e) => setMotherTongue(e.target.value)}
                placeholder="e.g., Odia, Hindi"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="adm_blood"
                className="block text-xs font-bold text-[#102B52]"
              >
                Blood Group (Optional)
              </label>
              <select
                id="adm_blood"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              >
                <option value="">Not specified</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>
          </div>

          {/* Private Accessibility / Learning Support (Strictly Optional & Private) */}
          <div className="rounded-xl border border-[#DBD5C9] bg-[#EFECE4] p-3.5 space-y-2">
            <label className="flex min-h-11 items-start gap-3 text-xs font-semibold text-[#102B52] cursor-pointer">
              <input
                type="checkbox"
                checked={requiresSupport}
                onChange={(e) => setRequiresSupport(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#9E947E] text-[#102B52]"
              />
              <span>
                Child requires classroom accessibility or learning-support
                accommodations (Optional — kept strictly private for Principal &amp;
                Counsellor review)
              </span>
            </label>
            {requiresSupport && (
              <textarea
                rows={2}
                maxLength={400}
                value={supportNotes}
                onChange={(e) => setSupportNotes(e.target.value)}
                placeholder="Briefly describe required classroom or accessibility support..."
                aria-label="Accessibility support notes"
                className="min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#FAF8F4] px-3 py-2 text-base sm:text-sm"
              />
            )}
          </div>

          {/* CBSE Rule 6.5 & Rule 7.3 Advisories */}
          {isClassNineOrTen && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2 text-xs text-amber-950">
              <p className="font-bold">
                CBSE Examination Bye-Laws — Rule 6.5 (Class IX &amp; X Admission Cutoff)
              </p>
              <p>
                Admissions to Class IX and above are generally permitted only up to{" "}
                <strong>31st August</strong> of the academic session, subject to
                fulfilling the mandatory <strong>75% attendance</strong> norm. Post-31st
                August admissions require prior approval from the CBSE Competent
                Authority.
              </p>
              <label className="flex min-h-11 items-center gap-2.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={rule65PostCutoff}
                  onChange={(e) => setRule65PostCutoff(e.target.checked)}
                  className="h-4 w-4 rounded border-amber-700"
                />
                <span>
                  This application is submitted after 31st August (requires CBSE
                  exception approval)
                </span>
              </label>
            </div>
          )}

          {isClassTen && (
            <div className="rounded-xl border-2 border-amber-500 bg-amber-50 p-4 space-y-3 text-xs text-amber-950">
              <p className="font-bold text-sm">
                CBSE Rule 7.3 Advisory — Direct Admission to Class X (Manual Principal Review Required)
              </p>
              <p>
                Under CBSE norms, Class IX &amp; X form a two-year integrated course. Direct admission to Class X is considered only in genuine parent-transfer / family-relocation cases after passing Class IX from a recognized/affiliated board, subject to <strong>manual Principal-level eligibility review</strong> and CBSE Regional Office approval.
              </p>
              <div>
                <label
                  htmlFor="adm_rule73"
                  className="block font-bold text-[#102B52]"
                >
                  Transfer / Relocation Reason (Required for Class X Review){" "}
                  <span className="text-red-600">*</span>
                </label>
                <textarea
                  ref={rule73Ref}
                  id="adm_rule73"
                  rows={2}
                  maxLength={500}
                  value={rule73Reason}
                  onChange={(e) => {
                    setRule73Reason(e.target.value);
                    clearErr("rule73Reason");
                  }}
                  placeholder="e.g., Parent transferred to Khordha; student passed Class IX from a CBSE-affiliated school..."
                  className="mt-1 min-h-11 w-full rounded-xl border border-amber-400 bg-white px-3 py-2 text-base sm:text-sm"
                />
                {errors.rule73Reason && (
                  <p className="mt-1 font-medium text-red-700">
                    {errors.rule73Reason}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="adm_reg_no"
                  className="block font-bold text-[#102B52]"
                >
                  Class IX CBSE / Board Registration No.{" "}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  id="adm_reg_no"
                  type="text"
                  maxLength={60}
                  value={previousBoardRegNo}
                  onChange={(e) => {
                    setPreviousBoardRegNo(e.target.value);
                    clearErr("previousBoardRegNo");
                  }}
                  placeholder="Enter CBSE Class IX Registration / Roll ID"
                  className="mt-1 min-h-11 w-full rounded-xl border border-amber-400 bg-white px-3 py-2 text-base sm:text-sm"
                />
                {errors.previousBoardRegNo && (
                  <p className="mt-1 font-medium text-red-700">
                    {errors.previousBoardRegNo}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION B */}
      <section className="cbse-print-block rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] overflow-hidden">
        <div className="bg-[#102B52] px-4 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wide text-white">
          Section B — Parent / Lawful Guardian Particulars
        </div>
        <div className="p-4 sm:p-6 space-y-4">
          <p className="text-xs text-[#2B384A]">
            Provide at least one parent&apos;s name (Father or Mother) or a Lawful
            Guardian with relationship.
          </p>
          {errors.parentOrGuardian && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {errors.parentOrGuardian}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="adm_father"
                className="block text-xs font-bold text-[#102B52]"
              >
                Father&apos;s Full Name
              </label>
              <input
                ref={fatherRef}
                id="adm_father"
                type="text"
                maxLength={120}
                value={fatherName}
                onChange={(e) => {
                  setFatherName(e.target.value);
                  clearErr("parentOrGuardian");
                }}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="adm_father_occ"
                className="block text-xs font-bold text-[#102B52]"
              >
                Father&apos;s Occupation (Optional)
              </label>
              <input
                id="adm_father_occ"
                type="text"
                maxLength={120}
                value={fatherOccupation}
                onChange={(e) => setFatherOccupation(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="adm_mother"
                className="block text-xs font-bold text-[#102B52]"
              >
                Mother&apos;s Full Name
              </label>
              <input
                id="adm_mother"
                type="text"
                maxLength={120}
                value={motherName}
                onChange={(e) => {
                  setMotherName(e.target.value);
                  clearErr("parentOrGuardian");
                }}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="adm_mother_occ"
                className="block text-xs font-bold text-[#102B52]"
              >
                Mother&apos;s Occupation (Optional)
              </label>
              <input
                id="adm_mother_occ"
                type="text"
                maxLength={120}
                value={motherOccupation}
                onChange={(e) => setMotherOccupation(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="adm_guardian"
                className="block text-xs font-bold text-[#102B52]"
              >
                Lawful Guardian Name (if applicable)
              </label>
              <input
                id="adm_guardian"
                type="text"
                maxLength={120}
                value={guardianName}
                onChange={(e) => {
                  setGuardianName(e.target.value);
                  clearErr("parentOrGuardian");
                }}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="adm_guardian_rel"
                className="block text-xs font-bold text-[#102B52]"
              >
                Guardian Relationship
              </label>
              <input
                id="adm_guardian_rel"
                type="text"
                maxLength={80}
                value={guardianRelationship}
                onChange={(e) => {
                  setGuardianRelationship(e.target.value);
                  clearErr("parentOrGuardian");
                }}
                placeholder="e.g., Maternal Uncle, Grandparent"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="adm_mobile"
                className="block text-xs font-bold text-[#102B52]"
              >
                Primary Mobile (10-digit) <span className="text-red-600">*</span>
              </label>
              <input
                ref={mobileRef}
                id="adm_mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={10}
                value={primaryMobile}
                onChange={(e) => {
                  setPrimaryMobile(e.target.value.replace(/\D/g, "").slice(0, 10));
                  clearErr("primaryMobile");
                }}
                placeholder="9439XXXXXX"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
              {errors.primaryMobile && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {errors.primaryMobile}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="adm_alt_mobile"
                className="block text-xs font-bold text-[#102B52]"
              >
                Alternate / WhatsApp (Optional)
              </label>
              <input
                id="adm_alt_mobile"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={alternateMobile}
                onChange={(e) => {
                  setAlternateMobile(
                    e.target.value.replace(/\D/g, "").slice(0, 10)
                  );
                  clearErr("alternateMobile");
                }}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
              {errors.alternateMobile && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {errors.alternateMobile}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="adm_email"
                className="block text-xs font-bold text-[#102B52]"
              >
                Parent Email{" "}
                <span className="font-normal text-[#4A586E]">
                  (Verified for OTP session &amp; confirmation)
                </span>
              </label>
              <input
                id="adm_email"
                type="email"
                inputMode="email"
                autoComplete="email"
                maxLength={160}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearErr("email");
                }}
                placeholder="parent@example.com"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {errors.email}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <label
                htmlFor="adm_address"
                className="block text-xs font-bold text-[#102B52]"
              >
                Residential Address <span className="text-red-600">*</span>
              </label>
              <input
                ref={addressRef}
                id="adm_address"
                type="text"
                maxLength={300}
                value={addressLine}
                onChange={(e) => {
                  setAddressLine(e.target.value);
                  clearErr("addressLine");
                }}
                placeholder="House / Plot No., Street / Locality"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
              {errors.addressLine && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {errors.addressLine}
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="adm_city"
                className="block text-xs font-bold text-[#102B52]"
              >
                City / Town
              </label>
              <input
                id="adm_city"
                type="text"
                maxLength={80}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="adm_state"
                className="block text-xs font-bold text-[#102B52]"
              >
                State
              </label>
              <input
                id="adm_state"
                type="text"
                maxLength={80}
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="adm_pin"
                className="block text-xs font-bold text-[#102B52]"
              >
                PIN Code <span className="text-red-600">*</span>
              </label>
              <input
                ref={pinRef}
                id="adm_pin"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pinCode}
                onChange={(e) => {
                  setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  clearErr("pinCode");
                }}
                placeholder="752055"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
              {errors.pinCode && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {errors.pinCode}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION C */}
      {!showSectionC && applyingClass && (
        <section className="cbse-print-block rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] overflow-hidden">
          <div className="bg-[#102B52] px-4 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wide text-white">
            Section C — Previous Schooling (First-Time Entry)
          </div>
          <div className="p-4 sm:p-5 text-xs sm:text-sm text-[#2B384A]">
            No previous school record or Transfer Certificate (TC) is required for{" "}
            <strong>{applyingClass}</strong> first-time school applicants. Please
            proceed to Section D to upload the Birth Certificate (or request manual
            age-proof review) and photographs.
          </div>
        </section>
      )}

      {showSectionC && (
        <section className="cbse-print-block rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] overflow-hidden">
          <div className="bg-[#102B52] px-4 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wide text-white">
            Section C — Previous Academic Record{" "}
            {requireSectionC ? "(Required for Classes II–X)" : "(If Applicable — Optional for First-Time Class I Entrants)"}
          </div>
          <div className="p-4 sm:p-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <label
                htmlFor="adm_prev_school"
                className="block text-xs font-bold text-[#102B52]"
              >
                Previous School Name{" "}
                {requireSectionC && <span className="text-red-600">*</span>}
              </label>
              <input
                ref={prevSchoolRef}
                id="adm_prev_school"
                type="text"
                maxLength={200}
                value={previousSchool}
                onChange={(e) => {
                  setPreviousSchool(e.target.value);
                  clearErr("previousSchool");
                }}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
              {errors.previousSchool && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {errors.previousSchool}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="adm_prev_school_addr"
                className="block text-xs font-bold text-[#102B52]"
              >
                Previous School Address (Optional)
              </label>
              <input
                id="adm_prev_school_addr"
                type="text"
                maxLength={250}
                value={previousSchoolAddress}
                onChange={(e) => setPreviousSchoolAddress(e.target.value)}
                placeholder="City / District, State"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="adm_prev_school_recog"
                className="block text-xs font-bold text-[#102B52]"
              >
                Recognition / Affiliation No. (Optional)
              </label>
              <input
                id="adm_prev_school_recog"
                type="text"
                maxLength={120}
                value={previousSchoolRecognition}
                onChange={(e) => setPreviousSchoolRecognition(e.target.value)}
                placeholder="e.g., CBSE Affln No. / State Recog."
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="adm_prev_board"
                className="block text-xs font-bold text-[#102B52]"
              >
                Previous Board
              </label>
              <select
                id="adm_prev_board"
                value={previousBoard}
                onChange={(e) => setPreviousBoard(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              >
                <option value="CBSE">CBSE</option>
                <option value="ICSE">ICSE</option>
                <option value="BSE Odisha">BSE Odisha (State Board)</option>
                <option value="Other">Other Recognized Board</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="adm_last_class"
                className="block text-xs font-bold text-[#102B52]"
              >
                Last Class Attended{" "}
                {requireSectionC && <span className="text-red-600">*</span>}
              </label>
              <input
                id="adm_last_class"
                type="text"
                maxLength={40}
                value={lastClassAttended}
                onChange={(e) => {
                  setLastClassAttended(e.target.value);
                  clearErr("lastClassAttended");
                }}
                placeholder="e.g., Class IV"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
              {errors.lastClassAttended && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {errors.lastClassAttended}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="adm_last_class_passed"
                className="block text-xs font-bold text-[#102B52]"
              >
                Last Class Passed (Optional)
              </label>
              <input
                id="adm_last_class_passed"
                type="text"
                maxLength={40}
                value={lastClassPassed}
                onChange={(e) => setLastClassPassed(e.target.value)}
                placeholder="e.g., Class IV"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="adm_prev_session"
                className="block text-xs font-bold text-[#102B52]"
              >
                Previous Academic Session (Optional)
              </label>
              <input
                id="adm_prev_session"
                type="text"
                maxLength={20}
                value={previousAcademicSession}
                onChange={(e) => setPreviousAcademicSession(e.target.value)}
                placeholder="e.g., 2026-27"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="adm_prev_result"
                className="block text-xs font-bold text-[#102B52]"
              >
                Annual Exam Result / % (Optional)
              </label>
              <input
                id="adm_prev_result"
                type="text"
                maxLength={80}
                value={previousResultSummary}
                onChange={(e) => setPreviousResultSummary(e.target.value)}
                placeholder="e.g., Passed / 84%"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="adm_pass_year"
                className="block text-xs font-bold text-[#102B52]"
              >
                Year of Passing
              </label>
              <input
                id="adm_pass_year"
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={yearOfPassing}
                onChange={(e) => setYearOfPassing(e.target.value)}
                placeholder="e.g., 2027"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="adm_tc"
                className="block text-xs font-bold text-[#102B52]"
              >
                Transfer Certificate (TC) Status{" "}
                {requireSectionC && <span className="text-red-600">*</span>}
              </label>
              <select
                id="adm_tc"
                value={tcStatus}
                onChange={(e) => {
                  setTcStatus(e.target.value as TcStatus | "");
                  clearErr("tcStatus");
                }}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              >
                <option value="">Select TC Status</option>
                {TC_STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {errors.tcStatus && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {errors.tcStatus}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="adm_tc_no"
                className="block text-xs font-bold text-[#102B52]"
              >
                TC Number (If Issued)
              </label>
              <input
                id="adm_tc_no"
                type="text"
                maxLength={60}
                value={tcNumber}
                onChange={(e) => setTcNumber(e.target.value)}
                placeholder="TC Serial / Number"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="adm_tc_date"
                className="block text-xs font-bold text-[#102B52]"
              >
                TC Date of Issue (If Issued)
              </label>
              <input
                id="adm_tc_date"
                type="date"
                value={tcIssueDate}
                onChange={(e) => setTcIssueDate(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label
                htmlFor="adm_transfer_reason"
                className="block text-xs font-bold text-[#102B52]"
              >
                Reason for Transfer (Optional)
              </label>
              <input
                id="adm_transfer_reason"
                type="text"
                maxLength={300}
                value={transferReason}
                onChange={(e) => setTransferReason(e.target.value)}
                placeholder="e.g., Family relocation / Parent transfer / Seeking CBSE curriculum"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3 py-2 text-base sm:text-sm"
              />
            </div>
          </div>
        </section>
      )}

      {/* SECTION D */}
      <section className="cbse-print-block rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] overflow-hidden">
        <div className="bg-[#102B52] px-4 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wide text-white">
          Section D — Document Uploads and Original Document Verification
        </div>
        <div className="p-4 sm:p-6 space-y-4">
          <p className="rounded-xl border border-[#D9A441]/60 bg-[#EFECE4] p-3.5 text-xs sm:text-sm leading-relaxed text-[#1E2A3A]">
            {SECTION_D_DOCUMENT_INTRO}
          </p>

          {docError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800"
            >
              {docError}
            </div>
          )}

          <div className="grid gap-3.5 sm:grid-cols-2">
            {applicableRequirements.map((reqItem) => {
              const existing = uploadedDocs.find(
                (d) => d.requirement_key === reqItem.requirement_key
              );
              const isUploading = uploadingReqKey === reqItem.requirement_key;

              return (
                <div
                  key={reqItem.requirement_key}
                  className="rounded-xl border border-[#DBD5C9] bg-[#EFECE4] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-[#102B52]">
                        {reqItem.label}{" "}
                        {reqItem.is_required ? (
                          <span className="text-red-600">*</span>
                        ) : (
                          <span className="text-[11px] font-normal text-[#4A586E]">
                            (Optional)
                          </span>
                        )}
                      </h4>
                      <p className="mt-0.5 text-[11px] text-[#4A586E]">
                        {reqItem.description}
                      </p>
                      <p className="mt-0.5 text-[10px] font-semibold text-[#1D4F91]">
                        Formats: PDF, JPG, JPEG, PNG • Max {reqItem.max_file_size_mb} MB
                      </p>
                    </div>
                    {existing ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" />
                        Uploaded
                      </span>
                    ) : null}
                  </div>

                  {existing ? (
                    <div className="rounded-lg border border-[#CBD5E1] bg-white p-2.5 text-xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium text-[#102B52]">
                          {existing.original_file_name}
                        </span>
                        <span className="shrink-0 text-[10px] text-[#4A586E]">
                          {(existing.file_size_bytes / 1024).toFixed(0)} KB
                        </span>
                      </div>
                      <div className="no-print flex flex-wrap items-center gap-2">
                        {existing.previewUrl ? (
                          <a
                            href={existing.previewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-[#CBD5E1] px-3 text-xs font-semibold text-[#1D4F91] hover:bg-[#EFECE4]"
                          >
                            <FileCheck2 className="h-3.5 w-3.5" />
                            Preview
                          </a>
                        ) : null}
                        <label className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg border border-[#CBD5E1] px-3 text-xs font-semibold text-[#102B52] hover:bg-[#EFECE4]">
                          <Upload className="h-3.5 w-3.5" />
                          Replace
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                            className="sr-only"
                            disabled={!purchaseReceipt || isUploading}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              void handleDocUpload(reqItem, f);
                              e.target.value = "";
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => void handleDocRemove(existing.id)}
                          className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="no-print">
                      {purchaseReceipt ? (
                        <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#102B52]/50 bg-white px-3 py-2 text-xs font-bold text-[#102B52] hover:bg-[#FAF8F4]">
                          {isUploading ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin text-[#1D4F91]" />
                              <span>Uploading…</span>
                            </>
                          ) : (
                            <>
                              <Upload className="h-4 w-4 text-[#1D4F91]" />
                              <span>Upload File (PDF / Photo)</span>
                            </>
                          )}
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                            className="sr-only"
                            disabled={isUploading}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              void handleDocUpload(reqItem, f);
                              e.target.value = "";
                            }}
                          />
                        </label>
                      ) : (
                        <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950">
                          Verify your email above to unlock secure document uploads for this application.
                        </p>
                      )}
                    </div>
                  )}

                  {reqItem.allow_manual_review_alternative && purchaseReceipt && !existing && (
                    <div className="no-print rounded-lg border border-amber-300 bg-amber-50 p-2.5 space-y-2">
                      <label className="flex cursor-pointer items-start gap-2 text-[11px] font-semibold text-amber-950">
                        <input
                          type="checkbox"
                          checked={ageProofAltRequested}
                          onChange={(e) => setAgeProofAltRequested(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded border-amber-500 accent-[#102B52]"
                        />
                        <span>
                          Age proof document not currently available — request School Office manual review
                        </span>
                      </label>
                      {ageProofAltRequested && (
                        <input
                          type="text"
                          value={ageProofAltNote}
                          onChange={(e) => setAgeProofAltNote(e.target.value)}
                          placeholder="Optional note (e.g. hospital record / affidavit to be shown in person)"
                          className="min-h-11 w-full rounded-lg border border-amber-300 bg-white px-3 text-base sm:text-xs text-[#102B52]"
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION E */}
      <section className="cbse-print-block rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] overflow-hidden">
        <div className="bg-[#102B52] px-4 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wide text-white">
          Section E — Declarations, Privacy Notice &amp; Submit
        </div>
        <div className="p-4 sm:p-6 space-y-3.5">
          {/* Plain-Language Privacy & Admission Decision Notice */}
          <div className="rounded-xl border border-[#B3AA96] bg-white p-3.5 text-xs leading-relaxed text-[#2B384A] space-y-1.5">
            <p className="font-bold text-[#102B52]">
              Plain-Language Privacy &amp; Admission Notice (DPDP Act, 2023)
            </p>
            <p>
              <strong>What we collect &amp; why:</strong> Student, parent/guardian,
              academic history, and supporting document copies strictly to evaluate
              admission eligibility, verify originals, and contact you.
            </p>
            <p>
              <strong>Access &amp; retention:</strong> Stored in private,
              role-restricted school storage accessible only to authorized School Office
              administrators and the Principal (accessibility notes are restricted to
              Principal/Counsellor review). Records are retained for the admission cycle
              and statutory student-register period if enrolled. Contact{" "}
              <span className="font-semibold text-[#102B52]">
                {settings.email || "the School Office"}
              </span>{" "}
              to exercise correction or erasure rights.{" "}
              <Link href="/privacy-policy" className="font-semibold text-[#1D4F91] underline">
                Read full Privacy Policy
              </Link>
              .
            </p>
            <p className="text-[#102B52] font-semibold">
              Admission Disclaimer: Submitting this application does not guarantee
              admission. Final admission depends on eligibility verification, original
              document inspection, and seat availability.
            </p>
          </div>

          <label className="flex min-h-11 items-start gap-3 rounded-xl border border-[#DBD5C9] bg-[#EFECE4] p-3.5 text-xs sm:text-sm text-[#1E2A3A] cursor-pointer">
            <input
              ref={cbseDeclRef}
              type="checkbox"
              checked={cbseDeclaration}
              onChange={(e) => {
                setCbseDeclaration(e.target.checked);
                clearErr("cbseDeclaration");
              }}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#9E947E] text-[#102B52]"
            />
            <span>
              <strong>Accuracy &amp; Truthfulness Declaration:</strong> I declare that
              all information and uploaded document copies are accurate, and the
              student&apos;s Name and Date of Birth match the Birth Certificate /
              Transfer Certificate (essential for CBSE Class IX/X registration).{" "}
              <span className="text-red-600">*</span>
            </span>
          </label>
          {errors.cbseDeclaration && (
            <p className="text-xs font-medium text-red-700">
              {errors.cbseDeclaration}
            </p>
          )}

          <label className="flex min-h-11 items-start gap-3 rounded-xl border border-[#DBD5C9] bg-[#EFECE4] p-3.5 text-xs sm:text-sm text-[#1E2A3A] cursor-pointer">
            <input
              ref={dpdpRef}
              type="checkbox"
              checked={dpdpConsent}
              onChange={(e) => {
                setDpdpConsent(e.target.checked);
                clearErr("dpdpConsent");
              }}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#9E947E] text-[#102B52]"
            />
            <span>
              <strong>DPDP Act, 2023 Parental Consent:</strong> I consent to Sigma Public
              School, Khordha processing my child&apos;s and my details strictly for
              admission evaluation and office communication, as described in the{" "}
              <Link
                href="/privacy-policy"
                className="font-semibold text-[#1D4F91] underline"
              >
                Privacy Policy
              </Link>
              . <span className="text-red-600">*</span>
            </span>
          </label>
          {errors.dpdpConsent && (
            <p className="text-xs font-medium text-red-700">{errors.dpdpConsent}</p>
          )}

          <label className="flex min-h-11 items-start gap-3 rounded-xl border border-[#1D4F91]/30 bg-[#E4DDD0] p-3.5 text-xs sm:text-sm text-[#102B52] cursor-pointer">
            <input
              ref={adultRef}
              type="checkbox"
              checked={parentAdultConfirmed}
              onChange={(e) => {
                setParentAdultConfirmed(e.target.checked);
                clearErr("parentAdultConfirmed");
              }}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#9E947E] text-[#102B52]"
            />
            <span>
              <ShieldCheck className="mr-1 inline h-4 w-4 text-[#1D4F91]" />
              <strong>Verifiable Adult Parent / Guardian Confirmation (DPDP Rules 2025):</strong>{" "}
              I confirm that I am an adult (18+ years) parent or lawful guardian of this
              child. My email OTP verification and in-person adult ID verification at the
              School Office prior to enrolment complete verifiable parental consent.{" "}
              <span className="text-red-600">*</span>
            </span>
          </label>
          {errors.parentAdultConfirmed && (
            <p className="text-xs font-medium text-red-700">
              {errors.parentAdultConfirmed}
            </p>
          )}

          <label className="flex min-h-11 items-start gap-3 rounded-xl border border-[#DBD5C9] bg-white p-3.5 text-xs sm:text-sm text-[#2B384A] cursor-pointer">
            <input
              type="checkbox"
              checked={mediaPublicityConsent}
              onChange={(e) => setMediaPublicityConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#9E947E] text-[#102B52]"
            />
            <span>
              <strong>Separate Optional School Media Consent (Optional):</strong> If
              enrolled, I permit the school to include my child&apos;s photograph or
              event video in official school newsletters or campus gallery (this is{" "}
              <strong>optional</strong> and not required for admission).
            </span>
          </label>

          {TURNSTILE_SITE_KEY && (
            <div className="no-print w-full overflow-x-auto pt-1">
              <div
                ref={turnstileContainerRef}
                data-size="flexible"
                className="min-h-[65px]"
              />
            </div>
          )}

          {serverError && (
            <div
              role="alert"
              aria-live="polite"
              className="no-print animate-tab-enter rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
            >
              {serverError}
            </div>
          )}

          <div className="no-print flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2 overflow-x-clip">
            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className={`group min-h-[48px] w-full sm:w-auto border border-[#D9A441]/80 shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.97] ${
                buttonShake ? "animate-button-shake" : ""
              }`}
            >
              {isSubmitting ? (
                <span className="inline-flex items-center gap-2">
                  {isLaunchingPlane ? (
                    <Send className="h-4 w-4 text-[#D9A441] animate-plane-launch" />
                  ) : (
                    <Loader2 className="h-4 w-4 animate-spin text-[#D9A441]" />
                  )}
                  <span>Submitting Application…</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-2">
                  <Send className="h-4 w-4 text-[#D9A441] transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-0.5" />
                  <span>
                    {serverError ? "Try Again" : "Submit Admission Application"}
                  </span>
                </span>
              )}
            </Button>

            {purchaseReceipt && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={savingDraft || isSubmitting}
                onClick={() => void handleSaveDraft()}
                className="min-h-[48px] w-full sm:w-auto"
              >
                <Save className="h-4 w-4 text-[#1D4F91]" />
                <span>{savingDraft ? "Saving Draft…" : "Save Draft"}</span>
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => window.print()}
              className="group min-h-[48px] w-full sm:w-auto border-[#102B52] hover:bg-[#102B52] hover:text-white transition-all duration-200"
            >
              <Printer className="h-4 w-4 transition-transform duration-200 group-hover:scale-110 group-hover:-translate-y-0.5" />
              <span>Print Blank Form (A4)</span>
            </Button>

            {draftSavedLabel && (
              <span className="text-xs font-semibold text-emerald-800">
                {draftSavedLabel}
              </span>
            )}

            <Button
              type="button"
              variant="ghost"
              size="lg"
              disabled={isSubmitting}
              onClick={handleReset}
              className="min-h-[48px] w-full sm:w-auto"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Print-Only Signature & Office Use Block */}
      <div className="print-only-block cbse-print-section border-t-2 border-[#102B52] pt-4 text-xs">
        <div className="grid grid-cols-2 gap-6">
          <div className="pt-8 border-b border-[#475569] pb-1">
            <strong>Parent / Lawful Guardian Signature &amp; Date</strong>
          </div>
          <div className="rounded border border-[#64748B] p-3">
            <p className="font-bold uppercase text-[#102B52]">For Office Use Only</p>
            <p className="mt-1">Application Ref No: _____________________</p>
            <p className="mt-1">Documents Verified By: ___________________</p>
            <p className="mt-1">Class Allotted: __________ Admission No: ________</p>
            <p className="mt-3">Principal&apos;s Signature &amp; School Seal: __________</p>
          </div>
        </div>
      </div>
    </form>
    </>
  );
}
