-- ============================================================================
-- SIGMA PUBLIC SCHOOL — INDEPENDENT ADMISSION SESSIONS (NO ONLINE PAYMENT)
-- Migration: 20261214000001_independent_admission_sessions.sql
-- Preserves all historical payment tables, orders, documents, and drafts.
-- ============================================================================

begin;

-- 1. Independent Parent Admission Sessions (Email-OTP verified, no payment required)
create table if not exists public.admission_sessions (
  id uuid primary key default gen_random_uuid(),
  academic_session text not null,
  applying_class text not null,
  parent_email text not null,
  parent_email_normalized text not null,
  session_token_hash text unique,
  legacy_payment_order_id uuid references public.admission_payment_orders(id) on delete restrict,
  admission_application_id uuid references public.admission_applications(id) on delete set null,
  form_status text not null default 'session_active'
    check (form_status in ('session_active', 'draft', 'submitted')),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_admission_sessions_email_session
  on public.admission_sessions (parent_email_normalized, academic_session);

drop trigger if exists trg_admission_sessions_updated_at on public.admission_sessions;
create trigger trg_admission_sessions_updated_at
  before update on public.admission_sessions
  for each row execute function public.set_updated_at();

alter table public.admission_sessions enable row level security;

create policy "MFA admins can view admission_sessions"
  on public.admission_sessions
  for select
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER'])
  );

-- 2. Allow admission_form_drafts to belong to either an admission_session OR a legacy payment_order
alter table public.admission_form_drafts
  alter column payment_order_id drop not null;

alter table public.admission_form_drafts
  add column if not exists admission_session_id uuid unique references public.admission_sessions(id) on delete restrict;

-- 3. Allow admission_application_documents & admission_applications to link to admission_session_id
alter table public.admission_application_documents
  add column if not exists admission_session_id uuid references public.admission_sessions(id) on delete restrict;

create index if not exists idx_admission_docs_session_id
  on public.admission_application_documents (admission_session_id);

alter table public.admission_applications
  add column if not exists admission_session_id uuid references public.admission_sessions(id) on delete restrict;

create index if not exists idx_admission_apps_session_id
  on public.admission_applications (admission_session_id);

-- 4. Update atomic submission RPC to support both admission_session_id and legacy payment_order_id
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
  v_admission_session_id uuid := nullif(trim(coalesce(p_application->>'admission_session_id', '')), '')::uuid;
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

  if v_app_id is null and v_admission_session_id is not null then
    select aa.id, aa.reference_no
    into v_app_id, v_ref
    from public.admission_applications aa
    where aa.admission_session_id = v_admission_session_id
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
      admission_session_id,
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
      primary_contact_role,
      primary_phone,
      alternate_phone,
      email,
      residential_address,
      previous_school_name,
      previous_school_board,
      previous_class_passed,
      tc_number,
      tc_date,
      birth_certificate_number,
      class_x_transfer_reason,
      class_ix_cbse_reg_no,
      principal_review_required,
      principal_review_status,
      dpdp_consent_given,
      dpdp_consent_timestamp,
      parent_declaration_accepted,
      status,
      application_status,
      source_ip_hash
    )
    values (
      v_ref,
      v_idempotency_key,
      v_payment_order_id,
      v_admission_session_id,
      coalesce(nullif(trim(coalesce(p_application->>'academic_session', '')), ''), '2027-28'),
      v_applying_class,
      p_application->>'student_name',
      (p_application->>'date_of_birth')::date,
      p_application->>'gender',
      coalesce(nullif(trim(coalesce(p_application->>'social_category', '')), ''), 'Prefer not to say'),
      coalesce(nullif(trim(coalesce(p_application->>'nationality', '')), ''), 'Indian'),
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
      p_application->>'primary_contact_role',
      p_application->>'primary_phone',
      coalesce(p_application->>'alternate_phone', ''),
      p_application->>'email',
      p_application->>'residential_address',
      coalesce(p_application->>'previous_school_name', ''),
      coalesce(p_application->>'previous_school_board', ''),
      coalesce(p_application->>'previous_class_passed', ''),
      coalesce(p_application->>'tc_number', ''),
      nullif(trim(coalesce(p_application->>'tc_date', '')), '')::date,
      coalesce(p_application->>'birth_certificate_number', ''),
      coalesce(p_application->>'class_x_transfer_reason', ''),
      coalesce(p_application->>'class_ix_cbse_reg_no', ''),
      v_principal_required,
      v_principal_status,
      coalesce((p_application->>'dpdp_consent_given')::boolean, false),
      coalesce((p_application->>'dpdp_consent_timestamp')::timestamptz, now()),
      coalesce((p_application->>'parent_declaration_accepted')::boolean, false),
      'submitted',
      'submitted',
      coalesce(p_application->>'source_ip_hash', '')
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
  if v_admission_session_id is not null then
    update public.admission_application_documents
       set application_id = v_app_id
     where admission_session_id = v_admission_session_id
       and application_id is null;

    update public.admission_form_drafts
       set form_status = 'submitted'
     where admission_session_id = v_admission_session_id;

    update public.admission_sessions
       set admission_application_id = v_app_id,
           form_status = 'submitted'
     where id = v_admission_session_id;
  end if;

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

commit;
