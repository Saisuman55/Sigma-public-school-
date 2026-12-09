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
