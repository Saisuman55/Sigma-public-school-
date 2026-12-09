-- ============================================================================
-- SIGMA PUBLIC SCHOOL — OUTBOX WORKER GRANT & GALLERY CONSENT RLS HARDENING
-- Migration: 20261209000004_outbox_permissions_and_gallery_consent.sql
-- Safe, additive, non-destructive migration.
-- ============================================================================

begin;

-- 1. Explicitly grant EXECUTE on atomic outbox claimer ONLY to service_role
-- (public, anon, and authenticated remain explicitly revoked).
revoke all on function public.claim_email_outbox_jobs(text, int, int)
  from public, anon, authenticated;
grant execute on function public.claim_email_outbox_jobs(text, int, int)
  to service_role;

-- 2. Track staging/public storage paths and withdrawal metadata on gallery_items
alter table public.gallery_items
  add column if not exists staged_path text not null default '',
  add column if not exists storage_path text not null default '',
  add column if not exists withdrawn_at timestamptz,
  add column if not exists withdrawn_by uuid references auth.users(id);

-- 3. Enforce verified parental consent, evidence & explicit approval on public gallery reads
drop policy if exists "Public can read published gallery_items" on public.gallery_items;
create policy "Public can read published gallery_items"
  on public.gallery_items
  for select
  to anon, authenticated
  using (
    (
      is_published = true
      and consent_status = 'VERIFIED'
      and consent_reference <> ''
      and consent_date is not null
      and approved_by is not null
      and approved_at is not null
    )
    or public.has_admin_role(
      array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'VIEWER', 'CMS_EDITOR']
    )
  );

-- 4. Prevent ordinary CONTENT_EDITOR/CMS_EDITOR from self-approving or publishing
--    gallery items directly; only SUPER_ADMIN and SCHOOL_ADMIN can approve/publish/withdraw.
drop policy if exists "Admins can manage gallery_items" on public.gallery_items;

create policy "Editors can insert pending gallery drafts"
  on public.gallery_items
  for insert
  to authenticated
  with check (
    public.has_admin_role(
      array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'CMS_EDITOR']
    )
    and is_published = false
    and consent_status = 'PENDING'
    and approved_by is null
    and approved_at is null
  );

create policy "Senior admins can update gallery_items"
  on public.gallery_items
  for update
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN']));

create policy "Senior admins can delete gallery_items"
  on public.gallery_items
  for delete
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN']));

commit;
