-- ============================================================================
-- SIGMA PUBLIC SCHOOL (KHORDHA, ODISHA) - IDEMPOTENT SEED FROM OLD SITE
-- Source: http://www.sigmapublicschool.org/ (Verified facts only, Zero Fabrication)
-- NOTE: Review extracted/EXTRACTED_SCHOOL_DATA.md before executing in Supabase.
-- ============================================================================

update public.school_settings
set
  school_name = 'Sigma Public School',
  location_label = 'Khordha, Odisha, India',
  established_year = 1994,
  classes_offered = 'Pre-Nursery to Class X',
  logo_url = '/school-assets/logo.jpg',
  address_line = 'T.L.C. Road, B.D.A. Colony, Khordha, Odisha — PIN: To be updated by School Office',
  phone = '+91 9439361634',
  whatsapp_number = '+91 9439361634',
  email = 'info@sigmapublicschool.org',
  office_hours = '8:00 AM – 5:00 PM (Monday to Saturday)',
  google_maps_embed_url = 'https://maps.google.com/maps?q=Sigma%20Public%20School%2CTLC%20Road%2C%20Khordha&t=&z=17&ie=UTF8&iwloc=&output=embed',
  google_maps_link = 'https://maps.google.com/?q=Sigma+Public+School,TLC+Road,Khordha',
  principal_photo_url = '/school-assets/principal.jpg',
  principal_message = 'Dear Parents, welcome to Sigma Public School, Khordha. We are committed to providing low-burden, stress-free, quality education from Pre-Nursery to Class X under qualified teachers who receive regular in-service training. Following our motto "To Learn to Lead", we nurture academic excellence alongside character, daily assembly values, yoga, and monthly parent-teacher interaction.',
  about_history = 'Established in 1994 and managed by Sigma Education Academy, Khordha, Sigma Public School is an English-medium co-educational school following the CBSE / NCERT curriculum from Pre-Nursery to Class X (State NOC Approved / COR No. 13266, RTE & RCFCE Act compliant).',
  about_vision = 'We envision providing diverse learning opportunities to ensure complete realization of each child''s potential—nurturing confident, socially sensitive, and environment-conscious learners.',
  about_mission = 'To create a nurturing and safe environment for learning, enhance social, academic, and creative skills, and ignite a spirit of enquiry through the partnership of management, teachers, and parents.',
  about_philosophy = 'Learning is a joyful, stress-free process built on Teaching Learning Materials (TLM), project work, daily morning assembly, yoga and meditation, and active parent-teacher collaboration.',
  about_management = 'Managed by Sigma Education Academy, Khordha (NOC Approved / COR No. 13266), committed to educational equity, RTE compliance, and transparent school governance.',
  about_methodology = 'Concept-first NCERT curriculum from Pre-Nursery to Class X using TLM, Smart Classes, Computer Lab (Class I onwards), Science Laboratory practicals, Spoken English, and regular weekly/monthly assessments.',
  school_timings = '8:00 AM – 5:00 PM (Divided into two shifts; confirm class shift with School Office)',
  updated_at = now()
where id = 1;

update public.disclosure_info
set
  complete_address = 'Sigma Public School, T.L.C. Road, B.D.A. Colony, Khordha, Odisha — PIN: To be updated by School Office',
  school_email = 'info@sigmapublicschool.org',
  contact_details = '+91 9439361634, 06755-221029',
  updated_at = now()
where id = 1;

insert into public.notices_events (title, summary, type, is_urgent, is_published)
select
  'Admissions Open: Pre-Nursery to Class X',
  'Age criteria as on 1st April: 3+ (Nursery), 4+ (LKG), 5+ (UKG / Std-I). Parents may submit an online Admission Enquiry or visit the School Office at T.L.C. Road, B.D.A. Colony, Khordha.',
  'NOTICE',
  true,
  true
where not exists (
  select 1 from public.notices_events where title = 'Admissions Open: Pre-Nursery to Class X'
);

insert into public.notices_events (title, summary, type, is_urgent, is_published)
select
  'Monthly Parent-Teacher Meeting (PTM)',
  'Monthly PTMs are conducted after periodic assessments to review student progress and share evaluated answer sheets with parents.',
  'NOTICE',
  false,
  true
where not exists (
  select 1 from public.notices_events where title = 'Monthly Parent-Teacher Meeting (PTM)'
);

insert into public.notices_events (title, summary, type, is_urgent, is_published)
select
  'Annual Sports Meet, Science Fair & Cultural Celebrations',
  'Students participate in Annual Sports, Science Fair, Quiz Competitions, Republic Day & Independence Day parades, and cultural programmes.',
  'EVENT',
  false,
  true
where not exists (
  select 1 from public.notices_events where title = 'Annual Sports Meet, Science Fair & Cultural Celebrations'
);

-- Authentic Gallery Items (downloaded to public/school-assets/gallery/)
insert into public.gallery_items (title, category, image_url, caption, is_published)
select v.title, v.category, v.image_url, v.caption, true
from (
  values
    ('Campus & Activity Moment 1', 'CAMPUS', '/school-assets/gallery/gal1.jpg', 'Archived photograph from Sigma Public School, Khordha.'),
    ('Campus & Activity Moment 2', 'CAMPUS', '/school-assets/gallery/gal2.jpg', 'Archived photograph from Sigma Public School, Khordha.'),
    ('Campus & Activity Moment 3', 'CAMPUS', '/school-assets/gallery/gal3.jpg', 'Archived photograph from Sigma Public School, Khordha.'),
    ('Academics & Classroom Moment 4', 'ACADEMICS', '/school-assets/gallery/gal4.jpg', 'Archived photograph from Sigma Public School, Khordha.'),
    ('Academics & Classroom Moment 5', 'ACADEMICS', '/school-assets/gallery/gal5.jpg', 'Archived photograph from Sigma Public School, Khordha.'),
    ('Academics & Classroom Moment 6', 'ACADEMICS', '/school-assets/gallery/gal6.jpg', 'Archived photograph from Sigma Public School, Khordha.'),
    ('Sports & Drill Moment 7', 'SPORTS', '/school-assets/gallery/gal7.jpg', 'Archived photograph from Sigma Public School, Khordha.'),
    ('Sports & Drill Moment 8', 'SPORTS', '/school-assets/gallery/gal8.jpg', 'Archived photograph from Sigma Public School, Khordha.'),
    ('Sports & Drill Moment 9', 'SPORTS', '/school-assets/gallery/gal9.jpg', 'Archived photograph from Sigma Public School, Khordha.'),
    ('School Event Moment 10', 'EVENTS', '/school-assets/gallery/gal10.jpg', 'Archived photograph from Sigma Public School, Khordha.'),
    ('School Event Moment 11', 'EVENTS', '/school-assets/gallery/gal11.jpg', 'Archived photograph from Sigma Public School, Khordha.'),
    ('School Event Moment 12', 'EVENTS', '/school-assets/gallery/gal12.jpg', 'Archived photograph from Sigma Public School, Khordha.')
) as v(title, category, image_url, caption)
where not exists (
  select 1 from public.gallery_items g where g.image_url = v.image_url
);
