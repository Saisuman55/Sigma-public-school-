-- ============================================================================
-- SIGMA PUBLIC SCHOOL — CBSE & ODISHA ADMISSION COMPLIANCE UPGRADES
-- Migration: 20261214000003_cbse_odisha_compliance_upgrades.sql
--
-- Backward-compatible column additions for:
--   - Section C academic & TC transfer details
--   - Class-wise age eligibility status & manual review request
--   - Separate optional media/publicity consent (DPDP Act 2023)
--   - Admin class allotment & admission number tracking
--
-- ROLLBACK PROCEDURE (if ever required):
--   alter table public.admission_applications
--     drop column if exists previous_school_address,
--     drop column if exists previous_school_recognition,
--     drop column if exists last_class_passed,
--     drop column if exists previous_academic_session,
--     drop column if exists previous_result_summary,
--     drop column if exists tc_number,
--     drop column if exists tc_issue_date,
--     drop column if exists transfer_reason,
--     drop column if exists age_eligibility_status,
--     drop column if exists age_eligibility_review_requested,
--     drop column if exists age_eligibility_review_note,
--     drop column if exists media_publicity_consent,
--     drop column if exists allotted_class,
--     drop column if exists allotted_admission_no;
-- ============================================================================

begin;

alter table public.admission_applications
  add column if not exists previous_school_address text not null default '',
  add column if not exists previous_school_recognition text not null default '',
  add column if not exists last_class_passed text not null default '',
  add column if not exists previous_academic_session text not null default '',
  add column if not exists previous_result_summary text not null default '',
  add column if not exists tc_number text not null default '',
  add column if not exists tc_issue_date text not null default '',
  add column if not exists transfer_reason text not null default '',
  add column if not exists age_eligibility_status text not null default 'ELIGIBLE',
  add column if not exists age_eligibility_review_requested boolean not null default false,
  add column if not exists age_eligibility_review_note text not null default '',
  add column if not exists media_publicity_consent boolean not null default false,
  add column if not exists allotted_class text not null default '',
  add column if not exists allotted_admission_no text not null default '';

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
  v_rule_6_5 boolean := coalesce((p_application->>'rule_6_5_post_cutoff')::boolean, false);
  v_age_review boolean := coalesce((p_application->>'age_eligibility_review_requested')::boolean, false);
  v_age_proof_alt boolean := coalesce((p_application->>'age_proof_alternative_requested')::boolean, false);
  v_principal_required boolean := (v_applying_class = 'Class X' or v_rule_6_5 or v_age_review or v_age_proof_alt);
  v_principal_status text := case when v_principal_required then 'PENDING_REVIEW' else 'NOT_REQUIRED' end;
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
      primary_mobile,
      alternate_mobile,
      email,
      address_line,
      city,
      state,
      pin_code,
      previous_school,
      previous_school_address,
      previous_school_recognition,
      previous_board,
      last_class_attended,
      last_class_passed,
      previous_academic_session,
      previous_result_summary,
      year_of_passing,
      tc_status,
      tc_number,
      tc_issue_date,
      transfer_reason,
      previous_board_reg_no,
      rule_7_3_transfer_reason,
      rule_6_5_post_cutoff,
      age_eligibility_status,
      age_eligibility_review_requested,
      age_eligibility_review_note,
      principal_review_required,
      principal_review_status,
      cbse_declaration,
      dpdp_consent,
      dpdp_consent_version,
      dpdp_consent_at,
      parent_adult_confirmed,
      parent_adult_verification_method,
      media_publicity_consent,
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
      v_admission_session_id,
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
      coalesce(p_application->>'previous_school_address', ''),
      coalesce(p_application->>'previous_school_recognition', ''),
      coalesce(p_application->>'previous_board', ''),
      coalesce(p_application->>'last_class_attended', ''),
      coalesce(p_application->>'last_class_passed', ''),
      coalesce(p_application->>'previous_academic_session', ''),
      coalesce(p_application->>'previous_result_summary', ''),
      coalesce(p_application->>'year_of_passing', ''),
      coalesce(p_application->>'tc_status', ''),
      coalesce(p_application->>'tc_number', ''),
      coalesce(p_application->>'tc_issue_date', ''),
      coalesce(p_application->>'transfer_reason', ''),
      coalesce(p_application->>'previous_board_reg_no', ''),
      coalesce(p_application->>'rule_7_3_transfer_reason', ''),
      v_rule_6_5,
      coalesce(nullif(p_application->>'age_eligibility_status', ''), 'ELIGIBLE'),
      v_age_review,
      coalesce(p_application->>'age_eligibility_review_note', ''),
      v_principal_required,
      v_principal_status,
      coalesce((p_application->>'cbse_declaration')::boolean, true),
      coalesce((p_application->>'dpdp_consent')::boolean, true),
      coalesce(nullif(p_application->>'dpdp_consent_version', ''), 'DPDP-2023-R2025-v2'),
      coalesce((p_application->>'dpdp_consent_at')::timestamptz, now()),
      coalesce((p_application->>'parent_adult_confirmed')::boolean, true),
      coalesce(nullif(p_application->>'parent_adult_verification_method', ''), 'EMAIL_OTP_AND_IN_PERSON_OFFICE_ID'),
      coalesce((p_application->>'media_publicity_consent')::boolean, false),
      'PENDING_OFFICE_VERIFICATION',
      'SUBMITTED',
      'submitted',
      'pending',
      'not_decided',
      v_age_proof_alt,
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
