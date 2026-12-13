-- ============================================================================
-- SIGMA PUBLIC SCHOOL — ADMISSION-FIRST APPLICATIONS, DOCUMENTS & SETTINGS
-- Migration: 20261213000001_admission_applications.sql
-- Safe, additive migration for Staging Supabase only.
-- ============================================================================

begin;

-- 1. Configurable session, open/closed state, and age-eligibility rules in school_settings
alter table public.school_settings
  add column if not exists active_academic_session text not null default '2027-28',
  add column if not exists admissions_open boolean not null default true,
  add column if not exists admissions_closed_message text not null default 'Online admissions for the current academic session are closed. Please contact the School Office in Khordha.',
  add column if not exists admission_age_cutoff_month int not null default 9 check (admission_age_cutoff_month between 1 and 12),
  add column if not exists admission_age_cutoff_day int not null default 1 check (admission_age_cutoff_day between 1 and 31),
  add column if not exists admission_age_advisory_only boolean not null default true;

-- 2. Strict AAL2 MFA helper dedicated to confidential admission records & documents
--    (Independent of global CMS AAL1 relaxation so applicant PII remains MFA-gated)
create or replace function public.is_strict_aal2()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and coalesce((select auth.jwt()->>'aal'), '') = 'aal2';
$$;

revoke all on function public.is_strict_aal2() from public, anon;
grant execute on function public.is_strict_aal2() to authenticated;

-- 3. Admission Applications Table
create table if not exists public.admission_applications (
  id uuid primary key default gen_random_uuid(),
  reference_no text not null unique,
  idempotency_key text unique,

  -- Section A: Admission & Student Particulars
  academic_session text not null default '2027-28',
  applying_class text not null check (
    applying_class in (
      'Pre-Nursery', 'Nursery', 'LKG', 'UKG',
      'Class I', 'Class II', 'Class III', 'Class IV', 'Class V',
      'Class VI', 'Class VII', 'Class VIII', 'Class IX', 'Class X'
    )
  ),
  student_name text not null,
  date_of_birth date not null,
  gender text not null check (gender in ('Male', 'Female', 'Other')),
  social_category text not null default '',
  nationality text not null default 'Indian',
  mother_tongue text not null default '',
  blood_group text not null default '',

  -- Private accessibility / learning support (never exposed publicly)
  requires_accessibility_support boolean not null default false,
  accessibility_support_notes text not null default '',

  -- Section B: Parent / Lawful Guardian Particulars (at least one required)
  father_name text not null default '',
  father_occupation text not null default '',
  mother_name text not null default '',
  mother_occupation text not null default '',
  guardian_name text not null default '',
  guardian_relationship text not null default '',
  primary_mobile text not null,
  alternate_mobile text not null default '',
  email text not null default '',
  address_line text not null,
  city text not null default 'Khordha',
  state text not null default 'Odisha',
  pin_code text not null,

  -- Section C: Previous Academic Record & CBSE Rule 6.5 / 7.3 Review
  previous_school text not null default '',
  previous_board text not null default '',
  last_class_attended text not null default '',
  year_of_passing text not null default '',
  tc_status text not null default '',
  previous_board_reg_no text not null default '',
  rule_7_3_transfer_reason text not null default '',
  rule_6_5_post_cutoff boolean not null default false,

  -- Manual Principal-level review for Class X (CBSE Rule 7.3)
  principal_review_required boolean not null default false,
  principal_review_status text not null default 'NOT_REQUIRED' check (
    principal_review_status in ('NOT_REQUIRED', 'PENDING_REVIEW', 'APPROVED', 'DECLINED')
  ),
  principal_reviewed_by uuid,
  principal_reviewed_at timestamptz,
  principal_review_notes text not null default '',

  -- Section E: Declarations & DPDP Act 2023 / Rules 2025 Verifiable Parental Consent
  cbse_declaration boolean not null default false,
  dpdp_consent boolean not null default false,
  dpdp_consent_version text not null default 'DPDP-2023-R2025-v1',
  dpdp_consent_at timestamptz not null default now(),
  parent_adult_confirmed boolean not null default false,
  parent_adult_verification_method text not null default 'SELF_ATTESTED_ADULT_DECLARATION_AND_OFFICE_ID',
  office_verifiable_consent_status text not null default 'PENDING_OFFICE_VERIFICATION' check (
    office_verifiable_consent_status in ('PENDING_OFFICE_VERIFICATION', 'VERIFIED_AT_OFFICE')
  ),

  -- Workflow & Attribution
  status text not null default 'SUBMITTED' check (
    status in ('SUBMITTED', 'UNDER_REVIEW', 'DOCS_VERIFIED', 'ADMITTED', 'WAITLISTED', 'WITHDRAWN')
  ),
  admin_notes text not null default '',
  utm_source text not null default '',
  utm_medium text not null default '',
  utm_campaign text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint chk_parent_or_guardian_required check (
    nullif(trim(father_name), '') is not null
    or nullif(trim(mother_name), '') is not null
    or nullif(trim(guardian_name), '') is not null
  )
);

create index if not exists idx_admission_applications_created_at
  on public.admission_applications (created_at desc);

create index if not exists idx_admission_applications_status
  on public.admission_applications (status);

create index if not exists idx_admission_applications_class
  on public.admission_applications (applying_class);

drop trigger if exists trg_admission_applications_updated_at on public.admission_applications;
create trigger trg_admission_applications_updated_at
  before update on public.admission_applications
  for each row execute function public.set_updated_at();

alter table public.admission_applications enable row level security;

-- Zero anon policies; VIEWER excluded; MFA (aal2) required
create policy "MFA admins can view admission_applications"
  on public.admission_applications
  for select
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER'])
  );

create policy "MFA admins can update admission_applications"
  on public.admission_applications
  for update
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER'])
  )
  with check (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER'])
  );

create policy "MFA senior admins can delete admission_applications"
  on public.admission_applications
  for delete
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN'])
  );

-- 4. Dedicated Admission Documents Table & Private Storage Bucket
create table if not exists public.admission_application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.admission_applications(id) on delete cascade,
  document_type text not null check (
    document_type in (
      'BIRTH_CERTIFICATE',
      'TRANSFER_CERTIFICATE',
      'PREVIOUS_REPORT_CARD',
      'STUDENT_PHOTO',
      'RESIDENCE_PROOF_VERIFIED',
      'CATEGORY_OR_SUPPORT_CERT',
      'CBSE_RULE_7_3_APPROVAL',
      'OTHER'
    )
  ),
  storage_bucket text not null default 'private-admissions',
  storage_path text not null,
  verification_status text not null default 'PENDING' check (
    verification_status in ('PENDING', 'VERIFIED', 'REJECTED')
  ),
  verified_by uuid,
  verified_at timestamptz,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_admission_docs_application_id
  on public.admission_application_documents (application_id);

drop trigger if exists trg_admission_docs_updated_at on public.admission_application_documents;
create trigger trg_admission_docs_updated_at
  before update on public.admission_application_documents
  for each row execute function public.set_updated_at();

alter table public.admission_application_documents enable row level security;

create policy "MFA admins can view admission_application_documents"
  on public.admission_application_documents
  for select
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER'])
  );

create policy "MFA admins can insert admission_application_documents"
  on public.admission_application_documents
  for insert
  to authenticated
  with check (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER'])
  );

create policy "MFA admins can update admission_application_documents"
  on public.admission_application_documents
  for update
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER'])
  )
  with check (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER'])
  );

create policy "MFA senior admins can delete admission_application_documents"
  on public.admission_application_documents
  for delete
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN'])
  );

-- Private storage bucket for verified admission documents (never public)
insert into storage.buckets (id, name, public)
values ('private-admissions', 'private-admissions', false)
on conflict (id) do update set public = false;

create policy "MFA admins can manage private-admissions objects"
  on storage.objects
  for all
  to authenticated
  using (
    bucket_id = 'private-admissions'
    and public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER'])
  )
  with check (
    bucket_id = 'private-admissions'
    and public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER'])
  );

-- 5. Extend email_outbox cleanly to support admission_applications alongside admission_enquiries
alter table public.email_outbox
  add column if not exists application_id uuid references public.admission_applications(id) on delete cascade;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'email_outbox_application_id_email_kind_key'
  ) then
    alter table public.email_outbox
      add constraint email_outbox_application_id_email_kind_key unique (application_id, email_kind);
  end if;
end $$;

-- 6. Atomic application + reference generation + email_outbox insertion RPC
create or replace function public.create_admission_application_with_outbox(
  p_application jsonb,
  p_outbox_jobs jsonb default '[]'::jsonb
)
returns table (
  application_id uuid,
  reference_no text,
  is_duplicate boolean,
  queued_count int
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_idempotency_key text := nullif(trim(coalesce(p_application->>'idempotency_key', '')), '');
  v_app_id uuid;
  v_ref text;
  v_year text := extract(year from now())::int::text;
  v_duplicate boolean := false;
  v_job jsonb;
  v_queued int := 0;
  v_applying_class text := p_application->>'applying_class';
  v_principal_required boolean := (v_applying_class = 'Class X');
  v_principal_status text := case when v_applying_class = 'Class X' then 'PENDING_REVIEW' else 'NOT_REQUIRED' end;
begin
  -- Check idempotency first so retries always preserve the original reference_no
  if v_idempotency_key is not null then
    select aa.id, aa.reference_no
    into v_app_id, v_ref
    from public.admission_applications aa
    where aa.idempotency_key = v_idempotency_key
    limit 1;

    if v_app_id is not null then
      v_duplicate := true;
    end if;
  end if;

  -- Generate atomic reference_no inside DB only for new inserts
  if v_app_id is null then
    loop
      v_ref := 'SPS-ADM-' || v_year || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
      exit when not exists (
        select 1 from public.admission_applications aa where aa.reference_no = v_ref
      );
    end loop;

    insert into public.admission_applications (
      reference_no,
      idempotency_key,
      academic_session,
      applying_class,
      student_name,
      date_of_birth,
      gender,
      social_category,
      nationality,
      mother_tongue,
      blood_group,
      requires_accessibility_support,
      accessibility_support_notes,
      father_name,
      father_occupation,
      mother_name,
      mother_occupation,
      guardian_name,
      guardian_relationship,
      primary_mobile,
      alternate_mobile,
      email,
      address_line,
      city,
      state,
      pin_code,
      previous_school,
      previous_board,
      last_class_attended,
      year_of_passing,
      tc_status,
      previous_board_reg_no,
      rule_7_3_transfer_reason,
      rule_6_5_post_cutoff,
      principal_review_required,
      principal_review_status,
      cbse_declaration,
      dpdp_consent,
      dpdp_consent_version,
      dpdp_consent_at,
      parent_adult_confirmed,
      parent_adult_verification_method,
      office_verifiable_consent_status,
      status,
      utm_source,
      utm_medium,
      utm_campaign
    )
    values (
      v_ref,
      v_idempotency_key,
      coalesce(nullif(p_application->>'academic_session', ''), '2027-28'),
      v_applying_class,
      p_application->>'student_name',
      (p_application->>'date_of_birth')::date,
      p_application->>'gender',
      coalesce(p_application->>'social_category', ''),
      coalesce(nullif(p_application->>'nationality', ''), 'Indian'),
      coalesce(p_application->>'mother_tongue', ''),
      coalesce(p_application->>'blood_group', ''),
      coalesce((p_application->>'requires_accessibility_support')::boolean, false),
      coalesce(p_application->>'accessibility_support_notes', ''),
      coalesce(p_application->>'father_name', ''),
      coalesce(p_application->>'father_occupation', ''),
      coalesce(p_application->>'mother_name', ''),
      coalesce(p_application->>'mother_occupation', ''),
      coalesce(p_application->>'guardian_name', ''),
      coalesce(p_application->>'guardian_relationship', ''),
      p_application->>'primary_mobile',
      coalesce(p_application->>'alternate_mobile', ''),
      coalesce(p_application->>'email', ''),
      p_application->>'address_line',
      coalesce(nullif(p_application->>'city', ''), 'Khordha'),
      coalesce(nullif(p_application->>'state', ''), 'Odisha'),
      p_application->>'pin_code',
      coalesce(p_application->>'previous_school', ''),
      coalesce(p_application->>'previous_board', ''),
      coalesce(p_application->>'last_class_attended', ''),
      coalesce(p_application->>'year_of_passing', ''),
      coalesce(p_application->>'tc_status', ''),
      coalesce(p_application->>'previous_board_reg_no', ''),
      coalesce(p_application->>'rule_7_3_transfer_reason', ''),
      coalesce((p_application->>'rule_6_5_post_cutoff')::boolean, false),
      v_principal_required,
      v_principal_status,
      coalesce((p_application->>'cbse_declaration')::boolean, true),
      coalesce((p_application->>'dpdp_consent')::boolean, true),
      coalesce(nullif(p_application->>'dpdp_consent_version', ''), 'DPDP-2023-R2025-v1'),
      coalesce((p_application->>'dpdp_consent_at')::timestamptz, now()),
      coalesce((p_application->>'parent_adult_confirmed')::boolean, true),
      coalesce(nullif(p_application->>'parent_adult_verification_method', ''), 'SELF_ATTESTED_ADULT_DECLARATION_AND_OFFICE_ID'),
      'PENDING_OFFICE_VERIFICATION',
      'SUBMITTED',
      coalesce(p_application->>'utm_source', ''),
      coalesce(p_application->>'utm_medium', ''),
      coalesce(p_application->>'utm_campaign', '')
    )
    on conflict (idempotency_key) do nothing
    returning id, public.admission_applications.reference_no
    into v_app_id, v_ref;

    -- Race-condition fallback if concurrent request inserted the same idempotency_key
    if v_app_id is null and v_idempotency_key is not null then
      select aa.id, aa.reference_no
      into v_app_id, v_ref
      from public.admission_applications aa
      where aa.idempotency_key = v_idempotency_key
      limit 1;
      v_duplicate := true;
    end if;
  end if;

  if v_app_id is null then
    raise exception 'Failed to insert or locate idempotent admission application';
  end if;

  if jsonb_typeof(p_outbox_jobs) = 'array' then
    for v_job in select * from jsonb_array_elements(p_outbox_jobs)
    loop
      insert into public.email_outbox (
        application_id,
        email_kind,
        recipient_email,
        subject,
        text_body,
        html_body,
        status
      )
      values (
        v_app_id,
        v_job->>'email_kind',
        v_job->>'recipient_email',
        replace(v_job->>'subject', '__REFERENCE_NO__', v_ref),
        replace(v_job->>'text_body', '__REFERENCE_NO__', v_ref),
        replace(v_job->>'html_body', '__REFERENCE_NO__', v_ref),
        'PENDING'
      )
      on conflict (application_id, email_kind) do nothing;
    end loop;
  end if;

  select count(*)::int
  into v_queued
  from public.email_outbox eo
  where eo.application_id = v_app_id;

  return query select v_app_id, v_ref, v_duplicate, v_queued;
end;
$$;

revoke all on function public.create_admission_application_with_outbox(jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.create_admission_application_with_outbox(jsonb, jsonb)
  to service_role;

commit;
