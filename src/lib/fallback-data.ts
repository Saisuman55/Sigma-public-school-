import type {
  DisclosureInfo,
  GalleryItem,
  NoticeEvent,
  SchoolSettings,
} from "./types";

export const FALLBACK_SCHOOL_SETTINGS: SchoolSettings = {
  id: 1,
  school_name: "Sigma Public School",
  location_label: "Khordha, Odisha, India",
  established_year: 1994,
  classes_offered: "Pre-Nursery to Class X",
  logo_url: "",
  address_line:
    "Khordha, Odisha, India — PIN: To be updated by School Office",
  phone: "",
  whatsapp_number: "",
  email: "",
  office_hours: "Monday to Saturday, 8:30 AM – 2:30 PM",
  google_maps_embed_url: "",
  google_maps_link: "",
  principal_name: "To be updated by School Office",
  principal_qualification: "To be updated by School Office",
  principal_photo_url: "",
  principal_message:
    "Welcome to Sigma Public School, Khordha. Established in 1994, our school is committed to nurturing curious, confident, and compassionate learners from Pre-Nursery to Class X in a safe, disciplined, and value-based learning environment.",
  about_history:
    "Established in 1994 in Khordha, Odisha, Sigma Public School has been dedicated to providing holistic, value-oriented school education from Pre-Nursery to Class X. Over the decades, we have focused on strong foundational literacy, conceptual clarity, and character building.",
  about_vision:
    "To nurture confident, compassionate, and responsible learners equipped with strong academic foundations and ethical values.",
  about_mission:
    "To deliver child-centred, conceptual learning from Pre-Nursery to Class X in a safe, inclusive, and disciplined campus environment.",
  about_philosophy:
    "Every child learns best when curiosity is encouraged, foundational skills are strengthened early, and character development walks alongside academic excellence.",
  about_management:
    "Guided by dedicated educational trustees and academic leadership committed to transparent governance, child safety, and continuous school improvement.",
  about_methodology:
    "Activity-based experiential learning in the Foundational stage (Pre-Nursery to UKG), concept mastery in Preparatory & Middle years (Classes I–VIII), and structured board readiness in Secondary classes (Classes IX–X).",
  school_timings: "To be updated by School Office",
  academic_calendar_pdf_url: "",
  external_erp_parent_url: "",
  external_erp_student_url: "",
  external_erp_staff_url: "",
};

export const FALLBACK_DISCLOSURE_INFO: DisclosureInfo = {
  id: 1,
  affiliation_no: "To be updated by School Office",
  school_code: "To be updated by School Office",
  complete_address:
    "Sigma Public School, Khordha, Odisha, India — PIN: To be updated by School Office",
  principal_name_qualification: "To be updated by School Office",
  school_email: "To be updated by School Office",
  contact_details: "To be updated by School Office",
  section_b_documents: [
    {
      key: "affiliation_letter",
      title:
        "Copies of Affiliation / Upgradation Letter and Recent Extension of Affiliation, if any",
      issuing_authority: "CBSE (If applicable)",
      validity: "To be updated",
      status: "PENDING_UPLOAD",
      pdf_url: "",
    },
    {
      key: "society_registration",
      title:
        "Copies of Societies / Trust / Company Registration / Renewal Certificate, as applicable",
      issuing_authority: "Registrar of Societies, Odisha",
      validity: "To be updated",
      status: "PENDING_UPLOAD",
      pdf_url: "",
    },
    {
      key: "state_noc",
      title:
        "Copy of No Objection Certificate (NOC) issued, if applicable, by the State Govt. / UT",
      issuing_authority: "Govt. of Odisha",
      validity: "To be updated",
      status: "PENDING_UPLOAD",
      pdf_url: "",
    },
    {
      key: "rte_recognition",
      title:
        "Copies of Recognition Certificate under RTE Act, 2009, and its renewal if applicable",
      issuing_authority: "District Education Officer (DEO)",
      validity: "To be updated",
      status: "PENDING_UPLOAD",
      pdf_url: "",
    },
    {
      key: "building_safety",
      title:
        "Copy of Valid Building Safety Certificate as per the National Building Code",
      issuing_authority: "Competent Authority / PWD",
      validity: "To be updated",
      status: "PENDING_UPLOAD",
      pdf_url: "",
    },
    {
      key: "fire_safety",
      title:
        "Copy of Valid Fire Safety Certificate issued by the Competent Authority",
      issuing_authority: "Odisha Fire & Emergency Service",
      validity: "To be updated",
      status: "PENDING_UPLOAD",
      pdf_url: "",
    },
    {
      key: "deo_self_cert",
      title:
        "Copy of the DEO Certificate submitted by the school for affiliation/upgradation/extension or Self Certification by school",
      issuing_authority: "DEO / School Management",
      validity: "To be updated",
      status: "PENDING_UPLOAD",
      pdf_url: "",
    },
    {
      key: "water_health_sanitation",
      title:
        "Copies of Valid Water, Health and Sanitation Certificates & Drinking Water Testing Report",
      issuing_authority: "Public Health / Municipal Authority",
      validity: "To be updated",
      status: "PENDING_UPLOAD",
      pdf_url: "",
    },
  ],
  fee_structure_pdf_url: "",
  academic_calendar_pdf_url: "",
  smc_list_pdf_url: "",
  pta_list_pdf_url: "",
  annual_report_pdf_url: "",
  last_three_year_result_pdf_url: "",
  class_x_results: [],
  vice_principal: "To be updated by School Office",
  total_teachers: "To be updated by School Office",
  tgt_count: "To be updated by School Office",
  prt_count: "To be updated by School Office",
  ntt_preprimary_count: "To be updated by School Office",
  teacher_section_ratio: "To be updated by School Office",
  special_educator: "To be updated by School Office",
  counsellor_wellness_teacher: "To be updated by School Office",
  staff_qualification_pdf_url: "",
  campus_area_sqm: "To be updated by School Office",
  classrooms_count_size: "To be updated by School Office",
  labs_count_size: "To be updated by School Office",
  internet_facility: "To be updated by School Office",
  girls_toilets: "To be updated by School Office",
  boys_toilets: "To be updated by School Office",
  cwsn_toilets: "To be updated by School Office",
  library_details: "To be updated by School Office",
  inspection_youtube_url: "",
};

export const FALLBACK_NOTICES: NoticeEvent[] = [
  {
    id: "fallback-notice-1",
    title: "Admissions Open: Pre-Nursery to Class X",
    summary:
      "Parents seeking admission for their wards in Foundational (Pre-Nursery to UKG), Preparatory & Middle (Classes I–VIII), or Secondary (Classes IX–X) may submit an online Admission Enquiry or visit the School Office in Khordha.",
    type: "NOTICE",
    is_urgent: true,
    event_date: null,
    pdf_url: "",
    is_published: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "fallback-notice-2",
    title: "Mandatory Public Disclosure Portal Updated",
    summary:
      "School regulatory records and CBSE Appendix-IX disclosure sections (Pre-Nursery to Class X) are maintained online for transparent parent and public review.",
    type: "NOTICE",
    is_urgent: false,
    event_date: null,
    pdf_url: "",
    is_published: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "fallback-event-1",
    title: "Parent Orientation & Campus Visit Days",
    summary:
      "Prospective families can schedule a guided campus visit with the School Office during working hours (Monday to Saturday).",
    type: "EVENT",
    is_urgent: false,
    event_date: null,
    pdf_url: "",
    is_published: true,
    created_at: new Date().toISOString(),
  },
];

export const FALLBACK_GALLERY: GalleryItem[] = [];
