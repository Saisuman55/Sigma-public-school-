-- ============================================================================
-- SIGMA PUBLIC SCHOOL — SECURITY HARDENING, MFA (AAL2), OUTBOX & STAGING
-- Migration: 20261209000003_security_hardening.sql
-- Safe, additive, non-destructive migration.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. ADMINISTRATOR IDENTITY MIGRATION & ROLE EXPANSION
-- ----------------------------------------------------------------------------
alter table public.admin_users
  add column if not exists auth_user_id uuid unique,
  add column if not exists updated_at timestamptz not null default now();

-- Preserve legacy CMS_EDITOR while introducing granular roles
alter table public.admin_users
  drop constraint if exists admin_users_role_check;

alter table public.admin_users
  add constraint admin_users_role_check check (
    role in (
      'SUPER_ADMIN',
      'SCHOOL_ADMIN',
      'ADMISSION_OFFICER',
      'CONTENT_EDITOR',
      'VIEWER',
      'CMS_EDITOR'
    )
  );

-- Safe, unambiguous backfill: only link when auth.users has exactly ONE
-- verified account (email_confirmed_at is not null) matching email.
with verified_matches as (
  select
    au.id as admin_id,
    u.id as auth_uid,
    count(*) over (partition by lower(u.email)) as match_count
  from public.admin_users au
  join auth.users u
    on lower(u.email) = lower(au.email)
   and u.email_confirmed_at is not null
  where au.auth_user_id is null
)
update public.admin_users target
set auth_user_id = vm.auth_uid,
    updated_at = now()
from verified_matches vm
where target.id = vm.admin_id
  and vm.match_count = 1;

-- ----------------------------------------------------------------------------
-- 2. HARDENED SECURITY DEFINER HELPERS (SET search_path = '', explicit grants)
-- ----------------------------------------------------------------------------
create or replace function public.is_aal2()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'aal') = 'aal2', false);
$$;

create or replace function public.is_allowlisted_for_mfa()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users au
    where au.auth_user_id = auth.uid()
      and au.is_active = true
  );
$$;

create or replace function public.has_admin_role(allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    allowed_roles is not null
    and coalesce(array_length(allowed_roles, 1), 0) > 0
    and public.is_aal2()
    and exists (
      select 1
      from public.admin_users au
      where au.auth_user_id = auth.uid()
        and au.is_active = true
        and au.role = any(allowed_roles)
    );
$$;

create or replace function public.is_school_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_admin_role(
    array[
      'SUPER_ADMIN',
      'SCHOOL_ADMIN',
      'ADMISSION_OFFICER',
      'CONTENT_EDITOR',
      'VIEWER',
      'CMS_EDITOR'
    ]
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_admin_role(array['SUPER_ADMIN']);
$$;

revoke all on function public.is_aal2() from public, anon;
revoke all on function public.is_allowlisted_for_mfa() from public, anon;
revoke all on function public.has_admin_role(text[]) from public, anon;
revoke all on function public.is_school_admin() from public, anon;
revoke all on function public.is_super_admin() from public, anon;

grant execute on function public.is_aal2() to authenticated;
grant execute on function public.is_allowlisted_for_mfa() to authenticated;
grant execute on function public.has_admin_role(text[]) to authenticated;
grant execute on function public.is_school_admin() to authenticated;
grant execute on function public.is_super_admin() to authenticated;

-- ----------------------------------------------------------------------------
-- 3. UPDATED RLS POLICIES (STRICT AAL2 + ROLE SEPARATION)
-- ----------------------------------------------------------------------------

-- 3a. admin_users: own row read by auth_user_id (allows MFA onboarding check)
drop policy if exists "Admins can read own admin_users row" on public.admin_users;
create policy "Admins can read own admin_users row"
  on public.admin_users
  for select
  to authenticated
  using (auth_user_id = auth.uid() or public.is_super_admin());

-- 3b. school_settings: public read, SUPER_ADMIN/SCHOOL_ADMIN AAL2 write
drop policy if exists "Admins can update school_settings" on public.school_settings;
create policy "Admins can update school_settings"
  on public.school_settings
  for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN']));

-- 3c. disclosure_info: public read, SUPER_ADMIN/SCHOOL_ADMIN/CONTENT_EDITOR/CMS_EDITOR AAL2 write
drop policy if exists "Admins can update disclosure_info" on public.disclosure_info;
create policy "Admins can update disclosure_info"
  on public.disclosure_info
  for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'CMS_EDITOR']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'CMS_EDITOR']));

-- 3d. notices_events: default draft + audit columns + AAL2 management
alter table public.notices_events
  alter column is_published set default false,
  add column if not exists published_by uuid references auth.users(id),
  add column if not exists published_at timestamptz;

drop policy if exists "Public can read published notices_events" on public.notices_events;
create policy "Public can read published notices_events"
  on public.notices_events
  for select
  to anon, authenticated
  using (
    is_published = true
    or public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'VIEWER', 'CMS_EDITOR'])
  );

drop policy if exists "Admins can manage notices_events" on public.notices_events;
create policy "Admins can manage notices_events"
  on public.notices_events
  for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'CMS_EDITOR']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'CMS_EDITOR']));

-- 3e. gallery_items: default draft + parental consent & approval fields
alter table public.gallery_items
  alter column is_published set default false,
  add column if not exists consent_status text not null default 'PENDING' check (consent_status in ('PENDING', 'VERIFIED', 'WITHDRAWN')),
  add column if not exists consent_reference text not null default '',
  add column if not exists consent_date date,
  add column if not exists approved_by uuid references auth.users(id),
  add column if not exists approved_at timestamptz;

drop policy if exists "Public can read published gallery_items" on public.gallery_items;
create policy "Public can read published gallery_items"
  on public.gallery_items
  for select
  to anon, authenticated
  using (
    is_published = true
    or public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'VIEWER', 'CMS_EDITOR'])
  );

drop policy if exists "Admins can manage gallery_items" on public.gallery_items;
create policy "Admins can manage gallery_items"
  on public.gallery_items
  for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'CMS_EDITOR']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'CMS_EDITOR']));

-- 3f. admission_enquiries: idempotency, consent version/timestamp, AAL2 role access
alter table public.admission_enquiries
  add column if not exists idempotency_key text unique,
  add column if not exists consent_version text not null default 'DPDP-2023-v1',
  add column if not exists consent_recorded_at timestamptz not null default now();

drop policy if exists "Only school admins can read or manage admission_enquiries" on public.admission_enquiries;

create policy "Admissions and admins can read enquiries"
  on public.admission_enquiries
  for select
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER', 'VIEWER']));

create policy "Admissions and admins can update enquiries"
  on public.admission_enquiries
  for update
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER']));

create policy "Super and school admins can delete enquiries"
  on public.admission_enquiries
  for delete
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN']));

-- ----------------------------------------------------------------------------
-- 4. ATOMIC EMAIL OUTBOX & ADMIN AUDIT LOGS
-- ----------------------------------------------------------------------------
create table if not exists public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid references public.admission_enquiries(id) on delete cascade,
  email_kind text not null check (email_kind in ('ADMIN_NOTIFICATION', 'PARENT_CONFIRMATION')),
  recipient_email text not null,
  subject text not null,
  text_body text not null,
  html_body text not null,
  status text not null default 'PENDING' check (
    status in ('PENDING', 'PROCESSING', 'SENT', 'FAILED', 'DEAD_LETTER')
  ),
  attempts int not null default 0,
  max_attempts int not null default 5,
  next_retry_at timestamptz not null default now(),
  locked_until timestamptz,
  locked_by text,
  last_error text not null default '',
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (enquiry_id, email_kind)
);

alter table public.email_outbox enable row level security;

create policy "Admins can view email_outbox"
  on public.email_outbox
  for select
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN']));

-- Atomic job claimer using FOR UPDATE SKIP LOCKED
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

revoke all on function public.claim_email_outbox_jobs(text, int, int) from public, anon, authenticated;

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_auth_user_id uuid references auth.users(id),
  actor_role text not null,
  action text not null,
  resource_type text not null,
  resource_id text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.admin_audit_logs enable row level security;

create policy "Super and school admins can read audit logs"
  on public.admin_audit_logs
  for select
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN']));

-- ----------------------------------------------------------------------------
-- 5. PRIVATE STAGING STORAGE BUCKET & HARDENED STORAGE POLICIES
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('private-staging', 'private-staging', false)
on conflict (id) do update set public = false;

drop policy if exists "Admin write access for public-disclosures" on storage.objects;
create policy "Admin write access for public-disclosures"
  on storage.objects
  for all
  to authenticated
  using (
    bucket_id = 'public-disclosures'
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'CMS_EDITOR'])
  )
  with check (
    bucket_id = 'public-disclosures'
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'CMS_EDITOR'])
  );

drop policy if exists "Admin write access for school-media" on storage.objects;
create policy "Admin write access for school-media"
  on storage.objects
  for all
  to authenticated
  using (
    bucket_id = 'school-media'
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'CMS_EDITOR'])
  )
  with check (
    bucket_id = 'school-media'
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'CMS_EDITOR'])
  );

create policy "Admin access for private-staging"
  on storage.objects
  for all
  to authenticated
  using (
    bucket_id = 'private-staging'
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'CMS_EDITOR'])
  )
  with check (
    bucket_id = 'private-staging'
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'CMS_EDITOR'])
  );

-- ----------------------------------------------------------------------------
-- 6. INDEXES & TIMESTAMP TRIGGERS
-- ----------------------------------------------------------------------------
create index if not exists idx_enquiries_status_created
  on public.admission_enquiries (status, created_at desc);

create index if not exists idx_notices_pub_urgent_created
  on public.notices_events (is_published, is_urgent desc, created_at desc);

create index if not exists idx_gallery_pub_cat_created
  on public.gallery_items (is_published, category, created_at desc);

create index if not exists idx_outbox_status_retry
  on public.email_outbox (status, next_retry_at asc);

create index if not exists idx_audit_logs_created
  on public.admin_audit_logs (created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_enquiries_updated_at on public.admission_enquiries;
create trigger trg_enquiries_updated_at
  before update on public.admission_enquiries
  for each row execute function public.set_updated_at();

drop trigger if exists trg_notices_updated_at on public.notices_events;
create trigger trg_notices_updated_at
  before update on public.notices_events
  for each row execute function public.set_updated_at();

drop trigger if exists trg_settings_updated_at on public.school_settings;
create trigger trg_settings_updated_at
  before update on public.school_settings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_disclosure_updated_at on public.disclosure_info;
create trigger trg_disclosure_updated_at
  before update on public.disclosure_info
  for each row execute function public.set_updated_at();

drop trigger if exists trg_outbox_updated_at on public.email_outbox;
create trigger trg_outbox_updated_at
  before update on public.email_outbox
  for each row execute function public.set_updated_at();

commit;
