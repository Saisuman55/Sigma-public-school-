-- ============================================================================
-- SIGMA PUBLIC SCHOOL — INDEPENDENT AUDIT REMEDIATION
-- Migration: 20261209000006_audit_remediation.sql
-- Safe, additive, non-destructive migration.
-- ============================================================================

begin;

-- 1. Atomic enquiry + email_outbox insertion RPC
--    Ensures an enquiry is never persisted without its durable outbox jobs,
--    and reconciles missing outbox rows on idempotent retries.
create or replace function public.create_admission_enquiry_with_outbox(
  p_enquiry jsonb,
  p_outbox_jobs jsonb default '[]'::jsonb
)
returns table (
  enquiry_id uuid,
  reference_number text,
  is_duplicate boolean,
  queued_count int
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_idempotency_key text := nullif(trim(coalesce(p_enquiry->>'idempotency_key', '')), '');
  v_enquiry_id uuid;
  v_ref text;
  v_duplicate boolean := false;
  v_job jsonb;
  v_queued int := 0;
begin
  if v_idempotency_key is not null then
    insert into public.admission_enquiries (
      reference_number,
      idempotency_key,
      parent_name,
      mobile,
      email,
      student_name,
      interested_class,
      preferred_callback_method,
      preferred_callback_time,
      message,
      dpdp_consent,
      consent_version,
      consent_recorded_at,
      status,
      utm_source,
      utm_medium,
      utm_campaign,
      utm_content,
      landing_page
    )
    values (
      p_enquiry->>'reference_number',
      v_idempotency_key,
      p_enquiry->>'parent_name',
      p_enquiry->>'mobile',
      coalesce(p_enquiry->>'email', ''),
      p_enquiry->>'student_name',
      p_enquiry->>'interested_class',
      p_enquiry->>'preferred_callback_method',
      coalesce(p_enquiry->>'preferred_callback_time', ''),
      coalesce(p_enquiry->>'message', ''),
      coalesce((p_enquiry->>'dpdp_consent')::boolean, true),
      coalesce(nullif(p_enquiry->>'consent_version', ''), 'DPDP-2023-v1'),
      coalesce((p_enquiry->>'consent_recorded_at')::timestamptz, now()),
      coalesce(nullif(p_enquiry->>'status', ''), 'NEW'),
      coalesce(p_enquiry->>'utm_source', ''),
      coalesce(p_enquiry->>'utm_medium', ''),
      coalesce(p_enquiry->>'utm_campaign', ''),
      coalesce(p_enquiry->>'utm_content', ''),
      coalesce(p_enquiry->>'landing_page', '')
    )
    on conflict (idempotency_key) do nothing
    returning id, public.admission_enquiries.reference_number
    into v_enquiry_id, v_ref;

    if v_enquiry_id is null then
      select ae.id, ae.reference_number
      into v_enquiry_id, v_ref
      from public.admission_enquiries ae
      where ae.idempotency_key = v_idempotency_key
      limit 1;

      if v_enquiry_id is null then
        raise exception 'Failed to insert or locate idempotent enquiry';
      end if;
      v_duplicate := true;
    end if;
  else
    insert into public.admission_enquiries (
      reference_number,
      idempotency_key,
      parent_name,
      mobile,
      email,
      student_name,
      interested_class,
      preferred_callback_method,
      preferred_callback_time,
      message,
      dpdp_consent,
      consent_version,
      consent_recorded_at,
      status,
      utm_source,
      utm_medium,
      utm_campaign,
      utm_content,
      landing_page
    )
    values (
      p_enquiry->>'reference_number',
      null,
      p_enquiry->>'parent_name',
      p_enquiry->>'mobile',
      coalesce(p_enquiry->>'email', ''),
      p_enquiry->>'student_name',
      p_enquiry->>'interested_class',
      p_enquiry->>'preferred_callback_method',
      coalesce(p_enquiry->>'preferred_callback_time', ''),
      coalesce(p_enquiry->>'message', ''),
      coalesce((p_enquiry->>'dpdp_consent')::boolean, true),
      coalesce(nullif(p_enquiry->>'consent_version', ''), 'DPDP-2023-v1'),
      coalesce((p_enquiry->>'consent_recorded_at')::timestamptz, now()),
      coalesce(nullif(p_enquiry->>'status', ''), 'NEW'),
      coalesce(p_enquiry->>'utm_source', ''),
      coalesce(p_enquiry->>'utm_medium', ''),
      coalesce(p_enquiry->>'utm_campaign', ''),
      coalesce(p_enquiry->>'utm_content', ''),
      coalesce(p_enquiry->>'landing_page', '')
    )
    returning id, public.admission_enquiries.reference_number
    into v_enquiry_id, v_ref;
  end if;

  if jsonb_typeof(p_outbox_jobs) = 'array' then
    for v_job in select * from jsonb_array_elements(p_outbox_jobs)
    loop
      insert into public.email_outbox (
        enquiry_id,
        email_kind,
        recipient_email,
        subject,
        text_body,
        html_body,
        status
      )
      values (
        v_enquiry_id,
        v_job->>'email_kind',
        v_job->>'recipient_email',
        v_job->>'subject',
        v_job->>'text_body',
        v_job->>'html_body',
        'PENDING'
      )
      on conflict (enquiry_id, email_kind) do nothing;
    end loop;
  end if;

  select count(*)::int
  into v_queued
  from public.email_outbox eo
  where eo.enquiry_id = v_enquiry_id;

  return query select v_enquiry_id, v_ref, v_duplicate, v_queued;
end;
$$;

revoke all on function public.create_admission_enquiry_with_outbox(jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.create_admission_enquiry_with_outbox(jsonb, jsonb)
  to service_role;

-- 2. Recover expired final-attempt PROCESSING leases in claim_email_outbox_jobs
--    so crashed workers on their final attempt do not leave rows stuck in PROCESSING.
create or replace function public.claim_email_outbox_jobs(
  p_worker_id text,
  p_batch_size int default 10,
  p_lease_seconds int default 120
)
returns setof public.email_outbox
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit int := greatest(1, least(coalesce(p_batch_size, 10), 50));
  v_lease interval := make_interval(secs => greatest(30, least(coalesce(p_lease_seconds, 120), 600)));
begin
  -- Transition expired final-attempt leases to DEAD_LETTER first
  update public.email_outbox
  set status = 'DEAD_LETTER',
      locked_until = null,
      locked_by = null,
      last_error = case
        when last_error = '' then 'Processing lease expired on final attempt'
        else left(last_error || ' | Processing lease expired on final attempt', 300)
      end,
      updated_at = now()
  where status = 'PROCESSING'
    and locked_until is not null
    and locked_until < now()
    and attempts >= max_attempts;

  return query
  with due as (
    select eo.id
    from public.email_outbox eo
    where (
      eo.status in ('PENDING', 'FAILED')
      and eo.next_retry_at <= now()
      and eo.attempts < eo.max_attempts
    ) or (
      eo.status = 'PROCESSING'
      and eo.locked_until is not null
      and eo.locked_until < now()
      and eo.attempts < eo.max_attempts
    )
    order by eo.next_retry_at asc
    limit v_limit
    for update skip locked
  )
  update public.email_outbox target
  set status = 'PROCESSING',
      attempts = target.attempts + 1,
      locked_by = p_worker_id,
      locked_until = now() + v_lease,
      updated_at = now()
  from due
  where target.id = due.id
  returning target.*;
end;
$$;

revoke all on function public.claim_email_outbox_jobs(text, int, int)
  from public, anon, authenticated;
grant execute on function public.claim_email_outbox_jobs(text, int, int)
  to service_role;

-- 3. Track pending storage cleanup when gallery consent is withdrawn immediately
alter table public.gallery_items
  add column if not exists storage_cleanup_pending boolean not null default false;

-- 4. Tighten storage.objects RLS for public-disclosures and school-media
--    Editors can stage in private-staging and upload non-gallery branding/disclosures,
--    but ONLY senior admins (SUPER_ADMIN / SCHOOL_ADMIN) can publish to school-media/gallery/*
--    or delete from public buckets (school-media, public-disclosures).
drop policy if exists "Admin write access for public-disclosures" on storage.objects;
create policy "Editors can upload public-disclosures"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'public-disclosures'
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'CMS_EDITOR'])
  );

create policy "Senior admins can update or delete public-disclosures"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'public-disclosures'
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN'])
  );

drop policy if exists "Admin write access for school-media" on storage.objects;
create policy "Admins can upload non-gallery school-media"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'school-media'
    and (
      public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN'])
      or (
        public.has_admin_role(array['CONTENT_EDITOR', 'CMS_EDITOR'])
        and name not like 'gallery/%'
      )
    )
  );

create policy "Senior admins can update school-media"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'school-media'
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN'])
  )
  with check (
    bucket_id = 'school-media'
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN'])
  );

create policy "Senior admins can delete school-media"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'school-media'
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN'])
  );

commit;
