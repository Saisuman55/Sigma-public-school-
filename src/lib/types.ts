export const ALLOWED_CLASSES = [
  "Pre-Nursery",
  "Nursery",
  "LKG",
  "UKG",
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
] as const;

export type AllowedClass = (typeof ALLOWED_CLASSES)[number];

export type CallbackMethod = "Phone" | "WhatsApp" | "Email";

export type EnquiryStatus =
  | "NEW"
  | "CONTACTED"
  | "VISIT_SCHEDULED"
  | "CONVERTED"
  | "NOT_PROCEEDING";

export type NoticeType = "NOTICE" | "EVENT";

export type GalleryCategory = "CAMPUS" | "ACADEMICS" | "SPORTS" | "EVENTS";

export interface SchoolSettings {
  id: number;
  school_name: string;
  location_label: string;
  established_year: number;
  classes_offered: string;
  logo_url: string;
  address_line: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  office_hours: string;
  google_maps_embed_url: string;
  google_maps_link: string;
  principal_name: string;
  principal_qualification: string;
  principal_photo_url: string;
  principal_message: string;
  about_history: string;
  about_vision: string;
  about_mission: string;
  about_philosophy: string;
  about_management: string;
  about_methodology: string;
  school_timings: string;
  academic_calendar_pdf_url: string;
  external_erp_parent_url: string;
  external_erp_student_url: string;
  external_erp_staff_url: string;
  active_academic_session?: string;
  admissions_open?: boolean;
  admissions_closed_message?: string;
  admission_age_cutoff_month?: number;
  admission_age_cutoff_day?: number;
  admission_age_advisory_only?: boolean;
  admission_fee_paise?: number;
  updated_at?: string;
}

export type DisclosureDocStatus =
  | "UPLOADED"
  | "PENDING_UPLOAD"
  | "NOT_APPLICABLE";

export interface DisclosureDocumentRow {
  key: string;
  title: string;
  issuing_authority?: string;
  validity: string;
  status: DisclosureDocStatus;
  pdf_url: string;
}

export interface ClassXResultRow {
  year: string;
  registered: string;
  passed: string;
  pass_percentage: string;
  remarks: string;
}

export interface DisclosureInfo {
  id: number;
  affiliation_no: string;
  school_code: string;
  complete_address: string;
  principal_name_qualification: string;
  school_email: string;
  contact_details: string;
  section_b_documents: DisclosureDocumentRow[];
  fee_structure_pdf_url: string;
  academic_calendar_pdf_url: string;
  smc_list_pdf_url: string;
  pta_list_pdf_url: string;
  annual_report_pdf_url: string;
  last_three_year_result_pdf_url: string;
  class_x_results: ClassXResultRow[];
  vice_principal: string;
  total_teachers: string;
  tgt_count: string;
  prt_count: string;
  ntt_preprimary_count: string;
  teacher_section_ratio: string;
  special_educator: string;
  counsellor_wellness_teacher: string;
  staff_qualification_pdf_url: string;
  campus_area_sqm: string;
  classrooms_count_size: string;
  labs_count_size: string;
  internet_facility: string;
  girls_toilets: string;
  boys_toilets: string;
  cwsn_toilets: string;
  library_details: string;
  inspection_youtube_url: string;
  updated_at?: string;
}

export interface NoticeEvent {
  id: string;
  title: string;
  summary: string;
  type: NoticeType;
  is_urgent: boolean;
  event_date: string | null;
  pdf_url: string;
  is_published: boolean;
  created_at: string;
}

export type GalleryConsentStatus = "PENDING" | "VERIFIED" | "WITHDRAWN";

export interface GalleryItem {
  id: string;
  title: string;
  category: GalleryCategory;
  image_url: string;
  staged_path?: string;
  storage_path?: string;
  caption: string;
  is_published: boolean;
  consent_status?: GalleryConsentStatus;
  consent_reference?: string;
  consent_date?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
  withdrawn_at?: string | null;
  created_at: string;
}

export interface AdmissionEnquiry {
  id: string;
  reference_number: string;
  parent_name: string;
  mobile: string;
  email: string;
  student_name: string;
  interested_class: AllowedClass;
  preferred_callback_method: CallbackMethod;
  preferred_callback_time: string;
  message: string;
  dpdp_consent: boolean;
  status: EnquiryStatus;
  follow_up_notes: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content: string;
  landing_page: string;
  created_at: string;
}

export type ApplicationStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "DOCS_VERIFIED"
  | "ADMITTED"
  | "WAITLISTED"
  | "WITHDRAWN";

export type PrincipalReviewStatus =
  | "NOT_REQUIRED"
  | "PENDING_REVIEW"
  | "APPROVED"
  | "DECLINED";

export type TcStatus =
  | "Available Now"
  | "Applied – Will Submit Before Joining"
  | "Not Applicable (First Admission)";

export type AdmissionDocType =
  | "BIRTH_CERTIFICATE"
  | "TRANSFER_CERTIFICATE"
  | "PREVIOUS_REPORT_CARD"
  | "STUDENT_PHOTO"
  | "RESIDENCE_PROOF_VERIFIED"
  | "CATEGORY_OR_SUPPORT_CERT"
  | "CBSE_RULE_7_3_APPROVAL"
  | "OTHER";

export type AdmissionDocVerificationStatus =
  | "PENDING"
  | "VERIFIED"
  | "REJECTED";

export interface AdmissionApplicationDocument {
  id: string;
  application_id: string;
  document_type: AdmissionDocType;
  storage_bucket: string;
  storage_path: string;
  verification_status: AdmissionDocVerificationStatus;
  verified_by?: string | null;
  verified_at?: string | null;
  notes: string;
  created_at: string;
}

export interface AdmissionApplication {
  id: string;
  reference_no: string;
  academic_session: string;
  applying_class: AllowedClass;
  student_name: string;
  date_of_birth: string;
  gender: "Male" | "Female" | "Other";
  social_category: string;
  nationality: string;
  mother_tongue: string;
  blood_group: string;
  requires_accessibility_support: boolean;
  accessibility_support_notes: string;
  father_name: string;
  father_occupation: string;
  mother_name: string;
  mother_occupation: string;
  guardian_name: string;
  guardian_relationship: string;
  primary_mobile: string;
  alternate_mobile: string;
  email: string;
  address_line: string;
  city: string;
  state: string;
  pin_code: string;
  previous_school: string;
  previous_board: string;
  last_class_attended: string;
  year_of_passing: string;
  tc_status: string;
  previous_board_reg_no: string;
  rule_7_3_transfer_reason: string;
  rule_6_5_post_cutoff: boolean;
  principal_review_required: boolean;
  principal_review_status: PrincipalReviewStatus;
  principal_reviewed_by?: string | null;
  principal_reviewed_at?: string | null;
  principal_review_notes: string;
  cbse_declaration: boolean;
  dpdp_consent: boolean;
  dpdp_consent_version: string;
  dpdp_consent_at: string;
  parent_adult_confirmed: boolean;
  parent_adult_verification_method: string;
  office_verifiable_consent_status:
    | "PENDING_OFFICE_VERIFICATION"
    | "VERIFIED_AT_OFFICE";
  status: ApplicationStatus;
  admin_notes: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  created_at: string;
  updated_at?: string;
}

export type PaymentEnvironment = "sandbox" | "live";

export type PaymentStatus =
  | "created"
  | "pending"
  | "under_review"
  | "paid"
  | "expired"
  | "failed"
  | "manual_verification_required";

export type PaymentVerificationType =
  | "PENDING"
  | "AUTOMATIC_PG"
  | "MANUAL_BANK_VERIFIED"
  | "REJECTED";

export interface AdmissionPaymentOrder {
  id: string;
  payment_reference: string;
  admission_application_id: string | null;
  academic_session: string;
  applying_class: AllowedClass;
  amount_paise: number;
  currency: "INR";
  gateway_provider: string;
  gateway_order_id: string | null;
  gateway_client_order_id: string;
  payment_environment: PaymentEnvironment;
  payment_method: string;
  payment_status: PaymentStatus;
  payment_url: string;
  utr_reference: string | null;
  verification_type: PaymentVerificationType;
  last_event_sequence: number;
  last_gateway_status: string;
  last_gateway_sync_at: string | null;
  last_webhook_at: string | null;
  expires_at: string | null;
  paid_at: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdmissionPaymentEvent {
  id: string;
  event_id: string;
  event_sequence: number;
  payment_order_id: string | null;
  gateway_order_id: string;
  event_type: string;
  payment_environment: PaymentEnvironment;
  payload_hash: string;
  verification_result:
    | "VALID"
    | "INVALID_SIGNATURE"
    | "EXPIRED_TIMESTAMP"
    | "MALFORMED";
  processing_status:
    | "RECEIVED"
    | "PROCESSED"
    | "DUPLICATE"
    | "FAILED"
    | "QUARANTINED";
  error_category: string;
  retry_count: number;
  safe_summary: Record<string, unknown>;
  received_at: string;
  processed_at: string | null;
}

export interface PaymentAuditLog {
  id: string;
  payment_order_id: string | null;
  payment_reference: string;
  actor_user_id: string | null;
  actor_role: string;
  action: string;
  old_status: string;
  new_status: string;
  reason: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface PaymentAlert {
  id: string;
  alert_key: string;
  severity: "INFO" | "WARNING" | "CRITICAL";
  title: string;
  description: string;
  payment_order_id: string | null;
  payment_reference: string;
  status: "OPEN" | "ACKNOWLEDGED" | "RESOLVED";
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  created_at: string;
}

export interface PaymentGatewayHealthLog {
  id: string;
  environment: PaymentEnvironment;
  health_status:
    | "OPERATIONAL"
    | "DEGRADED"
    | "UNAVAILABLE"
    | "CONFIG_MISSING"
    | "SANDBOX_ONLY";
  latency_ms: number | null;
  error_summary: string;
  checked_at: string;
}
