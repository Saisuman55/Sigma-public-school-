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
  logo_url: "/school-assets/logo.jpg",
  address_line:
    "T.L.C. Road, B.D.A. Colony, Khordha, Odisha — PIN: To be updated by School Office",
  phone: "+91 9439361634",
  whatsapp_number: "+91 9439361634",
  email: "info@sigmapublicschool.org",
  office_hours: "8:00 AM – 5:00 PM (Monday to Saturday)",
  google_maps_embed_url:
    "https://maps.google.com/maps?q=Sigma%20Public%20School%2CTLC%20Road%2C%20Khordha&t=&z=17&ie=UTF8&iwloc=&output=embed",
  google_maps_link:
    "https://maps.google.com/?q=Sigma+Public+School,TLC+Road,Khordha",
  principal_name: "To be updated by School Office",
  principal_qualification: "To be updated by School Office",
  principal_photo_url: "/school-assets/principal.jpg",
  principal_message:
    "Dear Parents, welcome to Sigma Public School, Khordha. We are committed to providing low-burden, stress-free, quality education from Pre-Nursery to Class X under qualified teachers who receive regular in-service training. Following our motto \"To Learn to Lead\", we nurture academic excellence alongside character, daily assembly values, yoga, and monthly parent-teacher interaction.",
  about_history:
    "Established in 1994 and managed by Sigma Education Academy, Khordha, Sigma Public School is an English-medium co-educational school following the CBSE / NCERT curriculum from Pre-Nursery to Class X (State NOC Approved / COR No. 13266, RTE & RCFCE Act compliant).",
  about_vision:
    "We envision providing diverse learning opportunities to ensure complete realization of each child's potential—nurturing confident, socially sensitive, and environment-conscious learners.",
  about_mission:
    "To create a nurturing and safe environment for learning, enhance social, academic, and creative skills, and ignite a spirit of enquiry through the partnership of management, teachers, and parents.",
  about_philosophy:
    "Learning is a joyful, stress-free process built on Teaching Learning Materials (TLM), project work, daily morning assembly, yoga and meditation, and active parent-teacher collaboration.",
  about_management:
    "Managed by Sigma Education Academy, Khordha (NOC Approved / COR No. 13266), committed to educational equity, RTE compliance, and transparent school governance.",
  about_methodology:
    "Concept-first NCERT curriculum from Pre-Nursery to Class X using TLM, Smart Classes, Computer Lab (Class I onwards), Science Laboratory practicals, Spoken English, and regular weekly/monthly assessments.",
  school_timings: "8:00 AM – 5:00 PM (Divided into two shifts; confirm class shift with School Office)",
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
    "Sigma Public School, T.L.C. Road, B.D.A. Colony, Khordha, Odisha — PIN: To be updated by School Office",
  principal_name_qualification: "To be updated by School Office",
  school_email: "info@sigmapublicschool.org",
  contact_details: "+91 9439361634, 06755-221029",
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
      issuing_authority: "Sigma Education Academy, Khordha",
      validity: "To be updated",
      status: "PENDING_UPLOAD",
      pdf_url: "",
    },
    {
      key: "state_noc",
      title:
        "Copy of No Objection Certificate (NOC) issued, if applicable, by the State Govt. / UT",
      issuing_authority: "Education Dept., Govt. of Odisha (COR No. 13266)",
      validity: "To be updated",
      status: "PENDING_UPLOAD",
      pdf_url: "",
    },
    {
      key: "rte_recognition",
      title:
        "Copies of Recognition Certificate under RTE Act, 2009, and its renewal if applicable",
      issuing_authority: "District Education Officer (DEO), Khordha",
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
    id: "verified-notice-1",
    title: "Admissions Open: Pre-Nursery to Class X",
    summary:
      "Age criteria as on 1st April: 3+ (Nursery), 4+ (LKG), 5+ (UKG / Std-I). Parents may submit an online Admission Enquiry or visit the School Office at T.L.C. Road, B.D.A. Colony, Khordha.",
    type: "NOTICE",
    is_urgent: true,
    event_date: null,
    pdf_url: "",
    is_published: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "verified-notice-2",
    title: "Monthly Parent-Teacher Meeting (PTM)",
    summary:
      "Monthly PTMs are conducted after periodic assessments to review student progress and share evaluated answer sheets with parents.",
    type: "NOTICE",
    is_urgent: false,
    event_date: null,
    pdf_url: "",
    is_published: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "verified-event-1",
    title: "Annual Sports Meet, Science Fair & Cultural Celebrations",
    summary:
      "Students participate in Annual Sports, Science Fair, Quiz Competitions, Republic Day & Independence Day parades, and cultural programmes.",
    type: "EVENT",
    is_urgent: false,
    event_date: null,
    pdf_url: "",
    is_published: true,
    created_at: new Date().toISOString(),
  },
];

export const FALLBACK_GALLERY: GalleryItem[] = Array.from(
  { length: 25 },
  (_, idx) => {
    const n = idx + 1;
    let category: GalleryItem["category"];
    let label: string;

    if (n <= 3 || (n >= 13 && n <= 15)) {
      category = "CAMPUS";
      label = "Morning Assembly & Campus Life";
    } else if (n <= 6 || (n >= 16 && n <= 18)) {
      category = "ACADEMICS";
      label = "Classroom & TLM Learning";
    } else if (n <= 9 || (n >= 19 && n <= 21)) {
      category = "SPORTS";
      label = "Sports & Drill Practice";
    } else {
      category = "EVENTS";
      label = "Cultural & Annual Celebrations";
    }

    return {
      id: `old-site-gal-${n}`,
      title: `${label} (${n})`,
      category,
      image_url: `/school-assets/gallery/gal${n}.jpg`,
      caption:
        "Sigma Public School, T.L.C. Road, B.D.A. Colony, Khordha, Odisha.",
      is_published: true,
      created_at: new Date().toISOString(),
    };
  }
);
