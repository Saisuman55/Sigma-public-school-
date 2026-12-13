-- ============================================================================
-- SIGMA PUBLIC SCHOOL — ONLINE ADMISSION FORM WORKFLOW CORRECTION
-- Migration: 20261213000003_admission_form_workflow.sql
-- Apply to Staging Supabase (madipuyzaikxbhvtsgsn) first.
-- ============================================================================

begin;

-- 1. Configurable upload limits and approved fee-policy notice in school_settings
alter table public.school_settings
  add column if not exists max_file_size_mb int not null default 5
    check (max_file_size_mb between 1 and 20),
  add column if not exists max_total_upload_mb int not null default 25
    check (max_total_upload_mb between 5 and 100),
  add column if not exists form_fee_policy_notice text not null default 'Refund, cancellation, and applicable exemption policies for the ₹100 Admission Form Fee are governed by Sigma Public School''s approved policy (available at the School Office).';

-- 2. Extend admission_payment_orders for cross-device resume, duplicate-debit investigation & admin refunds
alter table public.admission_payment_orders
  add column if not exists payer_mobile_hash text not null default '',
  add column if not exists duplicate_debit_flagged boolean not null default false,
  add column if not exists duplicate_of_order_id uuid references public.admission_payment_orders(id) on delete set null,
  add column if not exists investigation_notes text not null default '',
  add column if not exists refund_status text not null default 'none'
    check (refund_status in ('none', 'requested', 'approved', 'processed', 'rejected')),
  add column if not exists refund_reference text not null default '',
  add column if not exists refund_amount_paise int not null default 0
    check (refund_amount_paise >= 0),
  add column if not exists refund_recorded_by uuid,
  add column if not exists refund_recorded_at timestamptz,
  add column if not exists refund_notes text not null default '';

-- Protect access tokens from accidental cascade deletion when orders exist
alter table public.admission_access_tokens
  drop constraint if exists admission_access_tokens_payment_order_id_fkey;
alter table public.admission_access_tokens
  add constraint admission_access_tokens_payment_order_id_fkey
    foreign key (payment_order_id) references public.admission_payment_orders(id) on delete restrict;

alter table public.admission_access_tokens
  add column if not exists revoked_at timestamptz,
  add column if not exists revoked_reason text not null default '';

-- 3. Separate Drafts Table (kept strictly separate from submitted admission_applications)
create table if not exists public.admission_form_drafts (
  id uuid primary key default gen_random_uuid(),
  payment_order_id uuid not null unique references public.admission_payment_orders(id) on delete restrict,
  academic_session text not null,
  applying_class text not null,
  draft_payload jsonb not null default '{}'::jsonb,
  form_status text not null default 'form_purchased'
    check (form_status in ('form_purchased', 'draft', 'submitted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_admission_form_drafts_updated_at on public.admission_form_drafts;
create trigger trg_admission_form_drafts_updated_at
  before update on public.admission_form_drafts
  for each row execute function public.set_updated_at();

alter table public.admission_form_drafts enable row level security;

create policy "MFA admins can view admission_form_drafts"
  on public.admission_form_drafts
  for select
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER'])
  );

-- 4. Separate status fields on submitted admission_applications
alter table public.admission_applications
  add column if not exists payment_order_id uuid unique references public.admission_payment_orders(id) on delete restrict,
  add column if not exists form_status text not null default 'submitted'
    check (form_status in ('form_purchased', 'draft', 'submitted', 'under_school_review', 'clarification_required', 'application_closed')),
  add column if not exists physical_verification_status text not null default 'pending'
    check (physical_verification_status in ('not_started', 'pending', 'partially_verified', 'verified', 'discrepancy_found')),
  add column if not exists admission_decision text not null default 'not_decided'
    check (admission_decision in ('not_decided', 'approved', 'not_approved', 'waitlisted')),
  add column if not exists admission_decision_by uuid,
  add column if not exists admission_decision_at timestamptz,
  add column if not exists admission_decision_notes text not null default '',
  add column if not exists clarification_message text not null default '',
  add column if not exists age_proof_alternative_requested boolean not null default false,
  add column if not exists age_proof_alternative_note text not null default '';

create index if not exists idx_admission_applications_form_status
  on public.admission_applications (form_status);

create index if not exists idx_admission_applications_decision
  on public.admission_applications (admission_decision);

-- 5. Extend admission_application_documents with independent copy review, physical verification & replacement history
alter table public.admission_application_documents
  drop constraint if exists admission_application_documents_application_id_fkey;

alter table public.admission_application_documents
  alter column application_id drop not null;

alter table public.admission_application_documents
  add constraint admission_application_documents_application_id_fkey
    foreign key (application_id) references public.admission_applications(id) on delete restrict;

alter table public.admission_application_documents
  drop constraint if exists admission_application_documents_document_type_check;

alter table public.admission_application_documents
  add constraint admission_application_documents_document_type_check
    check (
      document_type in (
        'STUDENT_PHOTO',
        'BIRTH_CERTIFICATE',
        'TRANSFER_CERTIFICATE',
        'PREVIOUS_REPORT_CARD',
        'PARENT_GUARDIAN_PHOTO',
        'RESIDENCE_PROOF_VERIFIED',
        'CATEGORY_OR_SUPPORT_CERT',
        'CBSE_RULE_7_3_APPROVAL',
        'OTHER'
      )
    );

alter table public.admission_application_documents
  add column if not exists payment_order_id uuid references public.admission_payment_orders(id) on delete restrict,
  add column if not exists requirement_key text not null default '',
  add column if not exists original_file_name text not null default '',
  add column if not exists mime_type text not null default '',
  add column if not exists file_size_bytes int not null default 0,
  add column if not exists is_active boolean not null default true,
  add column if not exists replaced_by_document_id uuid references public.admission_application_documents(id) on delete set null,
  add column if not exists copy_review_status text not null default 'uploaded'
    check (copy_review_status in ('upload_pending', 'uploaded', 'under_review', 'accepted', 'replacement_requested')),
  add column if not exists copy_reviewed_by uuid,
  add column if not exists copy_reviewed_at timestamptz,
  add column if not exists copy_review_notes text not null default '',
  add column if not exists original_presented boolean not null default false,
  add column if not exists original_verification_status text not null default 'pending'
    check (original_verification_status in ('not_started', 'pending', 'verified', 'discrepancy_found')),
  add column if not exists discrepancy_reason text not null default '',
  add column if not exists physical_verified_by uuid,
  add column if not exists physical_verified_at timestamptz,
  add column if not exists physical_verification_notes text not null default '';

create index if not exists idx_admission_docs_payment_order_id
  on public.admission_application_documents (payment_order_id);

-- 6. Configurable Document Requirements per Class
create table if not exists public.admission_document_requirements (
  id uuid primary key default gen_random_uuid(),
  requirement_key text not null unique,
  document_type text not null,
  label text not null,
  description text not null default '',
  applicable_classes text[] not null default array[
    'Pre-Nursery', 'Nursery', 'LKG', 'UKG',
    'Class I', 'Class II', 'Class III', 'Class IV', 'Class V',
    'Class VI', 'Class VII', 'Class VIII', 'Class IX', 'Class X'
  ],
  is_required boolean not null default true,
  allow_manual_review_alternative boolean not null default false,
  max_file_size_mb int not null default 5 check (max_file_size_mb between 1 and 20),
  display_order int not null default 1,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_admission_doc_reqs_updated_at on public.admission_document_requirements;
create trigger trg_admission_doc_reqs_updated_at
  before update on public.admission_document_requirements
  for each row execute function public.set_updated_at();

alter table public.admission_document_requirements enable row level security;

create policy "Anyone can view active document requirements"
  on public.admission_document_requirements
  for select
  to anon, authenticated
  using (is_active = true);

create policy "MFA senior admins can manage document requirements"
  on public.admission_document_requirements
  for all
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN'])
  )
  with check (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN'])
  );

insert into public.admission_document_requirements (
  requirement_key, document_type, label, description, applicable_classes, is_required, allow_manual_review_alternative, max_file_size_mb, display_order
)
values
  (
    'student_photo',
    'STUDENT_PHOTO',
    'Student Passport-Size Photograph',
    'Clear recent colour photograph of the student (JPG or PNG).',
    array['Pre-Nursery', 'Nursery', 'LKG', 'UKG', 'Class I', 'Class II', 'Class III', 'Class IV', 'Class V', 'Class VI', 'Class VII', 'Class VIII', 'Class IX', 'Class X'],
    true, false, 3, 1
  ),
  (
    'birth_certificate',
    'BIRTH_CERTIFICATE',
    'Birth Certificate / Applicable Proof of Age',
    'Clear copy or photo of Birth Certificate. If unavailable, select the School Office manual review option.',
    array['Pre-Nursery', 'Nursery', 'LKG', 'UKG', 'Class I', 'Class II', 'Class III', 'Class IV', 'Class V', 'Class VI', 'Class VII', 'Class VIII', 'Class IX', 'Class X'],
    true, true, 5, 2
  ),
  (
    'transfer_certificate',
    'TRANSFER_CERTIFICATE',
    'Transfer Certificate (TC)',
    'Transfer Certificate from previous school (required for Classes II to X; original must be submitted at verification).',
    array['Class II', 'Class III', 'Class IV', 'Class V', 'Class VI', 'Class VII', 'Class VIII', 'Class IX', 'Class X'],
    true, false, 5, 3
  ),
  (
    'previous_report_card',
    'PREVIOUS_REPORT_CARD',
    'Previous School Report Card / Marks Statement',
    'Most recent annual/term progress report from previous school.',
    array['Class I', 'Class II', 'Class III', 'Class IV', 'Class V', 'Class VI', 'Class VII', 'Class VIII', 'Class IX', 'Class X'],
    false, false, 5, 4
  ),
  (
    'parent_guardian_photo',
    'PARENT_GUARDIAN_PHOTO',
    'Parent / Legal Guardian Passport Photograph',
    'Recent passport-size photograph of parent or lawful guardian.',
    array['Pre-Nursery', 'Nursery', 'LKG', 'UKG', 'Class I', 'Class II', 'Class III', 'Class IV', 'Class V', 'Class VI', 'Class VII', 'Class VIII', 'Class IX', 'Class X'],
    true, false, 3, 5
  ),
  (
    'residence_proof',
    'RESIDENCE_PROOF_VERIFIED',
    'Residential Address Proof',
    'Utility bill, Voter ID, Driving Licence, Passport, or Ration Card (do not upload Aadhaar by default).',
    array['Pre-Nursery', 'Nursery', 'LKG', 'UKG', 'Class I', 'Class II', 'Class III', 'Class IV', 'Class V', 'Class VI', 'Class VII', 'Class VIII', 'Class IX', 'Class X'],
    true, false, 5, 6
  ),
  (
    'supporting_documents',
    'OTHER',
    'Other Approved Supporting Documents (Optional)',
    'Category certificate, CWSN support note, or CBSE Rule 7.3 transfer approval if applicable.',
    array['Pre-Nursery', 'Nursery', 'LKG', 'UKG', 'Class I', 'Class II', 'Class III', 'Class IV', 'Class V', 'Class VI', 'Class VII', 'Class VIII', 'Class IX', 'Class X'],
    false, false, 5, 7
  )
on conflict (requirement_key) do nothing;

-- 7. Immutable Admission Verification & Decision Audit History
create table if not exists public.admission_verification_audit_logs (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references public.admission_applications(id) on delete restrict,
  document_id uuid references public.admission_application_documents(id) on delete restrict,
  actor_user_id uuid,
  actor_role text not null,
  action text not null,
  old_value text not null default '',
  new_value text not null default '',
  notes text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admission_verif_audit_app_id
  on public.admission_verification_audit_logs (application_id, created_at desc);

alter table public.admission_verification_audit_logs enable row level security;

create policy "MFA admission admins can view verification audit logs"
  on public.admission_verification_audit_logs
  for select
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER'])
  );

-- 8. Update atomic submission RPC to bind payment_order_id, documents, and separate statuses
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
  v_payment_order_id uuid := nullif(trim(coalesce(p_application->>'payment_order_id', '')), '')::uuid;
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

  if v_app_id is null and v_payment_order_id is not null then
    select aa.id, aa.reference_no
    into v_app_id, v_ref
    from public.admission_applications aa
    where aa.payment_order_id = v_payment_order_id
    limit 1;

    if v_app_id is not null then
      v_duplicate := true;
    end if;
  end if;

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
      payment_order_id,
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
      form_status,
      physical_verification_status,
      admission_decision,
      age_proof_alternative_requested,
      age_proof_alternative_note,
      utm_source,
      utm_medium,
      utm_campaign
    )
    values (
      v_ref,
      v_idempotency_key,
      v_payment_order_id,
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
      'submitted',
      'pending',
      'not_decided',
      coalesce((p_application->>'age_proof_alternative_requested')::boolean, false),
      coalesce(p_application->>'age_proof_alternative_note', ''),
      coalesce(p_application->>'utm_source', ''),
      coalesce(p_application->>'utm_medium', ''),
      coalesce(p_application->>'utm_campaign', '')
    )
    on conflict (idempotency_key) do nothing
    returning id, public.admission_applications.reference_no
    into v_app_id, v_ref;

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

  -- Bind active uploaded documents & mark draft submitted atomically
  if v_payment_order_id is not null then
    update public.admission_application_documents
       set application_id = v_app_id
     where payment_order_id = v_payment_order_id
       and application_id is null;

    update public.admission_form_drafts
       set form_status = 'submitted'
     where payment_order_id = v_payment_order_id;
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
