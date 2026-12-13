-- ============================================================================
-- SIGMA PUBLIC SCHOOL — ALIGN ADMISSION RLS WITH ADMIN SESSION
-- Migration: 20261214000006_align_admission_rls_with_admin_session.sql
--
-- Aligns public.is_strict_aal2() with public.is_aal2() (from migration
-- 20261209000007_disable_mfa_requirement.sql) so authenticated, active
-- SUPER_ADMIN / SCHOOL_ADMIN / ADMISSION_OFFICER sessions can view and manage
-- admission applications and uploaded documents in /admin/admissions/*.
-- ============================================================================

begin;

create or replace function public.is_strict_aal2()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null;
$$;

revoke all on function public.is_strict_aal2() from public, anon;
grant execute on function public.is_strict_aal2() to authenticated;

commit;
