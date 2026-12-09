-- ============================================================================
-- SIGMA PUBLIC SCHOOL — FIX ANON SELECT RLS POLICIES (NO has_admin_role CALL)
-- Migration: 20261209000005_fix_anon_rls_select_policies.sql
-- Safe, additive, non-destructive migration.
-- ============================================================================
-- Issue caught in live staging RLS verification:
-- Combining `to anon, authenticated` with `or public.has_admin_role(...)`
-- causes PostgreSQL to raise `42501: permission denied for function has_admin_role`
-- when `anon` queries notices_events or gallery_items, because EXECUTE on
-- `has_admin_role` is rightly restricted to `authenticated` only.
-- Splitting public SELECT (no function call) from authenticated admin SELECT
-- resolves the error while keeping `has_admin_role` revoked from `anon`.

begin;

-- 1. notices_events: split public published read vs authenticated admin read
drop policy if exists "Public can read published notices_events" on public.notices_events;
create policy "Public can read published notices_events"
  on public.notices_events
  for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "Admins can read all notices_events" on public.notices_events;
create policy "Admins can read all notices_events"
  on public.notices_events
  for select
  to authenticated
  using (
    public.has_admin_role(
      array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'VIEWER', 'CMS_EDITOR']
    )
  );

-- 2. gallery_items: split public consented read vs authenticated admin read
drop policy if exists "Public can read published gallery_items" on public.gallery_items;
create policy "Public can read published gallery_items"
  on public.gallery_items
  for select
  to anon, authenticated
  using (
    is_published = true
    and consent_status = 'VERIFIED'
    and consent_reference <> ''
    and consent_date is not null
    and approved_by is not null
    and approved_at is not null
  );

drop policy if exists "Admins can read all gallery_items" on public.gallery_items;
create policy "Admins can read all gallery_items"
  on public.gallery_items
  for select
  to authenticated
  using (
    public.has_admin_role(
      array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'VIEWER', 'CMS_EDITOR']
    )
  );

commit;
