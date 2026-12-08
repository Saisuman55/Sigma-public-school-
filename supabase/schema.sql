-- ============================================================================
-- SIGMA PUBLIC SCHOOL (KHORDHA, ODISHA) - SUPABASE DATABASE SCHEMA & RLS
-- Scope: Official School Website & CMS (Pre-Nursery to Class X ONLY, Zero ERP)
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ADMIN ALLOWLIST TABLE & HELPER FUNCTION
-- Only emails listed here can access/mutate CMS tables and read enquiries.
-- ----------------------------------------------------------------------------
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text not null default 'School Administrator',
  role text not null default 'CMS_EDITOR' check (role in ('SUPER_ADMIN', 'CMS_EDITOR')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_school_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users au
    where lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and au.is_active = true
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users au
    where lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and au.is_active = true
      and au.role = 'SUPER_ADMIN'
  );
$$;

-- Users can read only their own allowlist row (avoids self-referential RLS recursion)
create policy "Admins can read own admin_users row"
  on public.admin_users
  for select
  to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

create policy "Super admins can insert admin_users"
  on public.admin_users
  for insert
  to authenticated
  with check (public.is_super_admin());

create policy "Super admins can update admin_users"
  on public.admin_users
  for update
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "Super admins can delete admin_users"
  on public.admin_users
  for delete
  to authenticated
  using (public.is_super_admin());

-- ----------------------------------------------------------------------------
-- 2. SCHOOL SETTINGS (SINGLETON ROW id = 1)
-- ----------------------------------------------------------------------------
create table if not exists public.school_settings (
  id int primary key default 1 check (id = 1),
  school_name text not null default 'Sigma Public School',
  location_label text not null default 'Khordha, Odisha, India',
  established_year int not null default 1994,
  classes_offered text not null default 'Pre-Nursery to Class X',
  logo_url text not null default '',
  address_line text not null default 'Khordha, Odisha, India — PIN: To be updated by School Office',
  phone text not null default '',
  whatsapp_number text not null default '',
  email text not null default '',
  office_hours text not null default 'Monday to Saturday, 8:30 AM – 2:30 PM',
  google_maps_embed_url text not null default '',
  google_maps_link text not null default '',
  principal_name text not null default 'To be updated by School Office',
  principal_qualification text not null default 'To be updated by School Office',
  principal_photo_url text not null default '',
  principal_message text not null default 'Welcome to Sigma Public School, Khordha. Established in 1994, our school is dedicated to nurturing curious minds from Pre-Nursery to Class X in a safe, disciplined, and value-driven learning environment.',
  about_history text not null default 'Founded in 1994 in Khordha, Odisha, Sigma Public School has served generations of families with foundational, preparatory, middle, and secondary education from Pre-Nursery to Class X.',
  about_vision text not null default 'To nurture confident, compassionate, and responsible learners equipped with strong academic foundations and ethical values.',
  about_mission text not null default 'To deliver child-centred, conceptual learning from Pre-Nursery to Class X in a safe, inclusive, and disciplined campus environment.',
  about_philosophy text not null default 'Every child learns best when curiosity is encouraged, fundamentals are strengthened early, and character development walks alongside academic growth.',
  about_management text not null default 'Guided by dedicated educational trustees and academic leadership committed to transparent governance and continuous school improvement.',
  about_methodology text not null default 'Activity-based experiential learning in the Foundational years, concept mastery in Preparatory and Middle stages, and structured board readiness in Classes IX–X.',
  school_timings text not null default 'To be updated by School Office',
  academic_calendar_pdf_url text not null default '',
  -- Optional external third-party ERP links (hidden completely if empty)
  external_erp_parent_url text not null default '',
  external_erp_student_url text not null default '',
  external_erp_staff_url text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.school_settings enable row level security;

create policy "Public can read school_settings"
  on public.school_settings
  for select
  to anon, authenticated
  using (true);

create policy "Admins can update school_settings"
  on public.school_settings
  for all
  to authenticated
  using (public.is_school_admin())
  with check (public.is_school_admin());

insert into public.school_settings (id) values (1) on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 3. CBSE MANDATORY PUBLIC DISCLOSURE (REVISED APPENDIX-IX, SINGLETON id = 1)
-- Strictly Pre-Nursery to Class X (NO Class XII, NO PGT fields)
-- ----------------------------------------------------------------------------
create table if not exists public.disclosure_info (
  id int primary key default 1 check (id = 1),
  -- Section A: General Information
  affiliation_no text not null default 'To be updated by School Office',
  school_code text not null default 'To be updated by School Office',
  complete_address text not null default 'Sigma Public School, Khordha, Odisha, India — PIN: To be updated by School Office',
  principal_name_qualification text not null default 'To be updated by School Office',
  school_email text not null default 'To be updated by School Office',
  contact_details text not null default 'To be updated by School Office',

  -- Section B: Documents & Information (8 standard rows)
  -- Each item: { "title": string, "validity": string, "status": "UPLOADED" | "PENDING_UPLOAD" | "NOT_APPLICABLE", "pdf_url": string }
  section_b_documents jsonb not null default '[
    {"key":"affiliation_letter","title":"Copies of Affiliation / Upgradation Letter and Recent Extension of Affiliation, if any","validity":"To be updated","status":"PENDING_UPLOAD","pdf_url":""},
    {"key":"society_registration","title":"Copies of Societies / Trust / Company Registration / Renewal Certificate, as applicable","validity":"To be updated","status":"PENDING_UPLOAD","pdf_url":""},
    {"key":"state_noc","title":"Copy of No Objection Certificate (NOC) issued, if applicable, by the State Govt. / UT","validity":"To be updated","status":"PENDING_UPLOAD","pdf_url":""},
    {"key":"rte_recognition","title":"Copies of Recognition Certificate under RTE Act, 2009, and its renewal if applicable","validity":"To be updated","status":"PENDING_UPLOAD","pdf_url":""},
    {"key":"building_safety","title":"Copy of Valid Building Safety Certificate as per the National Building Code","validity":"To be updated","status":"PENDING_UPLOAD","pdf_url":""},
    {"key":"fire_safety","title":"Copy of Valid Fire Safety Certificate issued by the Competent Authority","validity":"To be updated","status":"PENDING_UPLOAD","pdf_url":""},
    {"key":"deo_self_cert","title":"Copy of the DEO Certificate submitted by the school for affiliation/upgradation/extension or Self Certification by school","validity":"To be updated","status":"PENDING_UPLOAD","pdf_url":""},
    {"key":"water_health_sanitation","title":"Copies of Valid Water, Health and Sanitation Certificates & Drinking Water Testing Report","validity":"To be updated","status":"PENDING_UPLOAD","pdf_url":""}
  ]'::jsonb,

  -- Section C: Result & Academics (Class X ONLY - no Class XII)
  fee_structure_pdf_url text not null default '',
  academic_calendar_pdf_url text not null default '',
  smc_list_pdf_url text not null default '',
  pta_list_pdf_url text not null default '',
  annual_report_pdf_url text not null default '',
  last_three_year_result_pdf_url text not null default '',
  class_x_results jsonb not null default '[]'::jsonb,

  -- Section D: Staff (Teaching - Strictly Principal, TGT, PRT, Pre-Primary/NTT; NO PGT)
  vice_principal text not null default 'To be updated by School Office',
  total_teachers text not null default 'To be updated by School Office',
  tgt_count text not null default 'To be updated by School Office',
  prt_count text not null default 'To be updated by School Office',
  ntt_preprimary_count text not null default 'To be updated by School Office',
  teacher_section_ratio text not null default 'To be updated by School Office',
  special_educator text not null default 'To be updated by School Office',
  counsellor_wellness_teacher text not null default 'To be updated by School Office',
  staff_qualification_pdf_url text not null default '',

  -- Section E: School Infrastructure
  campus_area_sqm text not null default 'To be updated by School Office',
  classrooms_count_size text not null default 'To be updated by School Office',
  labs_count_size text not null default 'To be updated by School Office',
  internet_facility text not null default 'To be updated by School Office',
  girls_toilets text not null default 'To be updated by School Office',
  boys_toilets text not null default 'To be updated by School Office',
  cwsn_toilets text not null default 'To be updated by School Office',
  library_details text not null default 'To be updated by School Office',
  inspection_youtube_url text not null default '',

  updated_at timestamptz not null default now()
);

alter table public.disclosure_info enable row level security;

create policy "Public can read disclosure_info"
  on public.disclosure_info
  for select
  to anon, authenticated
  using (true);

create policy "Admins can update disclosure_info"
  on public.disclosure_info
  for all
  to authenticated
  using (public.is_school_admin())
  with check (public.is_school_admin());

insert into public.disclosure_info (id) values (1) on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 4. NOTICES & EVENTS
-- ----------------------------------------------------------------------------
create table if not exists public.notices_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null,
  type text not null check (type in ('NOTICE', 'EVENT')),
  is_urgent boolean not null default false,
  event_date date,
  pdf_url text not null default '',
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notices_events enable row level security;

create policy "Public can read published notices_events"
  on public.notices_events
  for select
  to anon, authenticated
  using (is_published = true or public.is_school_admin());

create policy "Admins can manage notices_events"
  on public.notices_events
  for all
  to authenticated
  using (public.is_school_admin())
  with check (public.is_school_admin());

-- ----------------------------------------------------------------------------
-- 5. CAMPUS GALLERY
-- ----------------------------------------------------------------------------
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('CAMPUS', 'ACADEMICS', 'SPORTS', 'EVENTS')),
  image_url text not null,
  caption text not null default '',
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.gallery_items enable row level security;

create policy "Public can read published gallery_items"
  on public.gallery_items
  for select
  to anon, authenticated
  using (is_published = true or public.is_school_admin());

create policy "Admins can manage gallery_items"
  on public.gallery_items
  for all
  to authenticated
  using (public.is_school_admin())
  with check (public.is_school_admin());

-- ----------------------------------------------------------------------------
-- 6. ADMISSION ENQUIRIES (LOCKED TO ADMINS ONLY)
-- Public submissions go exclusively through POST /api/enquiries using
-- SUPABASE_SERVICE_ROLE_KEY after honeypot, validation, and rate limiting.
-- ----------------------------------------------------------------------------
create table if not exists public.admission_enquiries (
  id uuid primary key default gen_random_uuid(),
  reference_number text not null unique,
  parent_name text not null,
  mobile text not null,
  email text not null default '',
  student_name text not null,
  interested_class text not null check (
    interested_class in (
      'Pre-Nursery', 'Nursery', 'LKG', 'UKG',
      'Class I', 'Class II', 'Class III', 'Class IV', 'Class V',
      'Class VI', 'Class VII', 'Class VIII', 'Class IX', 'Class X'
    )
  ),
  preferred_callback_method text not null check (preferred_callback_method in ('Phone', 'WhatsApp', 'Email')),
  preferred_callback_time text not null default '',
  message text not null default '',
  dpdp_consent boolean not null default true,
  status text not null default 'NEW' check (
    status in ('NEW', 'CONTACTED', 'VISIT_SCHEDULED', 'CONVERTED', 'NOT_PROCEEDING')
  ),
  follow_up_notes text not null default '',
  utm_source text not null default '',
  utm_medium text not null default '',
  utm_campaign text not null default '',
  utm_content text not null default '',
  landing_page text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admission_enquiries enable row level security;

create policy "Only school admins can read or manage admission_enquiries"
  on public.admission_enquiries
  for all
  to authenticated
  using (public.is_school_admin())
  with check (public.is_school_admin());

-- ----------------------------------------------------------------------------
-- 7. STORAGE BUCKETS & POLICIES
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('public-disclosures', 'public-disclosures', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('school-media', 'school-media', true)
on conflict (id) do nothing;

create policy "Public read access for public-disclosures"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'public-disclosures');

create policy "Admin write access for public-disclosures"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'public-disclosures' and public.is_school_admin())
  with check (bucket_id = 'public-disclosures' and public.is_school_admin());

create policy "Public read access for school-media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'school-media');

create policy "Admin write access for school-media"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'school-media' and public.is_school_admin())
  with check (bucket_id = 'school-media' and public.is_school_admin());
