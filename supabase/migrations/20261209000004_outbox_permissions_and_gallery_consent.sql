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

-- 2. Enforce verified parental consent + explicit approval on public gallery reads
drop policy if exists "Public can read published gallery_items" on public.gallery_items;
create policy "Public can read published gallery_items"
  on public.gallery_items
  for select
  to anon, authenticated
  using (
    (
      is_published = true
      and consent_status = 'VERIFIED'
      and approved_by is not null
    )
    or public.has_admin_role(
      array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'CONTENT_EDITOR', 'VIEWER', 'CMS_EDITOR']
    )
  );

commit;
