-- ============================================================================
-- SIGMA PUBLIC SCHOOL — DISABLE MANDATORY AAL2 MFA REQUIREMENT
-- Migration: 20261209000007_disable_mfa_requirement.sql
-- Allows authenticated, active, allowlisted admin_users (AAL1 or AAL2)
-- to access CMS tables without mandatory TOTP MFA enrollment.
-- ============================================================================

begin;

create or replace function public.is_aal2()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null;
$$;

revoke all on function public.is_aal2() from public, anon;
grant execute on function public.is_aal2() to authenticated;

commit;
