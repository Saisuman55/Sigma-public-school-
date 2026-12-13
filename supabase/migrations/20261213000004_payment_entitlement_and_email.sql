-- ============================================================================
-- SIGMA PUBLIC SCHOOL — PAYMENT CONFIRMATION EMAIL & PERMANENT FORM ENTITLEMENT
-- Migration: 20261213000004_payment_entitlement_and_email.sql
-- Apply to Staging Supabase (madipuyzaikxbhvtsgsn) first.
-- ============================================================================

begin;

-- 1. Store verified parent email on admission_payment_orders
alter table public.admission_payment_orders
  add column if not exists parent_email text not null default '',
  add column if not exists parent_email_normalized text not null default '';

create index if not exists idx_payment_orders_email_session
  on public.admission_payment_orders (parent_email_normalized, academic_session, payment_status);

-- 2. Persistent Admission Form Entitlements (one verified ₹100 purchase -> one form)
create table if not exists public.admission_form_entitlements (
  id uuid primary key default gen_random_uuid(),
  payment_order_id uuid not null unique references public.admission_payment_orders(id) on delete restrict,
  academic_session text not null,
  parent_email text not null default '',
  parent_email_normalized text not null default '',
  payment_status text not null default 'payment_verified'
    check (payment_status in ('payment_pending', 'payment_verified', 'payment_failed', 'payment_expired', 'payment_under_review')),
  payment_verified_at timestamptz,
  form_access_status text not null default 'active'
    check (form_access_status in ('active', 'submitted', 'resolved')),
  form_draft_id uuid references public.admission_form_drafts(id) on delete set null,
  application_id uuid references public.admission_applications(id) on delete restrict,
  access_token_hash text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_entitlements_email_session
  on public.admission_form_entitlements (parent_email_normalized, academic_session);

drop trigger if exists trg_admission_form_entitlements_updated_at on public.admission_form_entitlements;
create trigger trg_admission_form_entitlements_updated_at
  before update on public.admission_form_entitlements
  for each row execute function public.set_updated_at();

alter table public.admission_form_entitlements enable row level security;

create policy "MFA admins can view admission_form_entitlements"
  on public.admission_form_entitlements
  for select
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER'])
  );

-- 3. Single-Use Hashed Email OTPs for Secure Purchase Lookup & Cross-Device Resume
create table if not exists public.admission_email_otps (
  id uuid primary key default gen_random_uuid(),
  email_normalized text not null,
  academic_session text not null,
  otp_hash text not null,
  purpose text not null check (purpose in ('CHECK_EXISTING_PURCHASE', 'RESUME_FORM_ACCESS')),
  attempts int not null default 0,
  max_attempts int not null default 5,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_admission_email_otps_lookup
  on public.admission_email_otps (email_normalized, academic_session, created_at desc);

alter table public.admission_email_otps enable row level security;
-- Zero client policies: OTPs are issued & verified strictly by service_role.

-- 4. Extend email_outbox for idempotent ADMISSION_FORM_PAYMENT_CONFIRMED notifications
alter table public.email_outbox
  add column if not exists payment_order_id uuid references public.admission_payment_orders(id) on delete restrict;

alter table public.email_outbox
  drop constraint if exists email_outbox_email_kind_check;

alter table public.email_outbox
  add constraint email_outbox_email_kind_check
    check (
      email_kind in (
        'ADMIN_NOTIFICATION',
        'PARENT_CONFIRMATION',
        'ADMISSION_FORM_PAYMENT_CONFIRMED',
        'ADMISSION_FORM_RECOVERY_OTP'
      )
    );

create unique index if not exists idx_email_outbox_payment_confirmed_unique
  on public.email_outbox (payment_order_id, email_kind)
  where payment_order_id is not null and email_kind = 'ADMISSION_FORM_PAYMENT_CONFIRMED';

commit;
