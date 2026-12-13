-- ============================================================================
-- SIGMA PUBLIC SCHOOL — UPI GATEWAY ADMISSION PAYMENTS & MONITORING
-- Migration: 20261213000002_admission_payments.sql
-- Additive migration for Staging Supabase only.
-- ============================================================================

begin;

-- 1. Configurable admission application fee (integer paise; default ₹100.00)
alter table public.school_settings
  add column if not exists admission_fee_paise int not null default 10000
    check (admission_fee_paise >= 0 and admission_fee_paise <= 10000000);

-- 2. Payment Orders Table
create table if not exists public.admission_payment_orders (
  id uuid primary key default gen_random_uuid(),
  payment_reference text not null unique,
  idempotency_key text unique,
  admission_application_id uuid references public.admission_applications(id) on delete set null,
  academic_session text not null default '2027-28',
  applying_class text not null check (
    applying_class in (
      'Pre-Nursery', 'Nursery', 'LKG', 'UKG',
      'Class I', 'Class II', 'Class III', 'Class IV', 'Class V',
      'Class VI', 'Class VII', 'Class VIII', 'Class IX', 'Class X'
    )
  ),
  amount_paise int not null check (amount_paise > 0),
  currency text not null default 'INR' check (currency = 'INR'),
  gateway_provider text not null default 'upi_gateway',
  gateway_order_id text unique,
  gateway_client_order_id text not null unique,
  payment_environment text not null default 'sandbox' check (payment_environment in ('sandbox', 'live')),
  payment_method text not null default 'upi_generic',
  payment_status text not null default 'created' check (
    payment_status in (
      'created',
      'pending',
      'under_review',
      'paid',
      'expired',
      'failed',
      'manual_verification_required'
    )
  ),
  payment_url text not null default '',
  utr_reference text,
  verification_type text not null default 'PENDING' check (
    verification_type in ('PENDING', 'AUTOMATIC_PG', 'MANUAL_BANK_VERIFIED', 'REJECTED')
  ),
  last_event_sequence int not null default 0,
  last_gateway_status text not null default '',
  last_gateway_sync_at timestamptz,
  last_webhook_at timestamptz,
  expires_at timestamptz,
  paid_at timestamptz,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payment_orders_status
  on public.admission_payment_orders (payment_status, payment_environment, created_at desc);

create index if not exists idx_payment_orders_utr
  on public.admission_payment_orders (utr_reference)
  where utr_reference is not null;

drop trigger if exists trg_payment_orders_updated_at on public.admission_payment_orders;
create trigger trg_payment_orders_updated_at
  before update on public.admission_payment_orders
  for each row execute function public.set_updated_at();

alter table public.admission_payment_orders enable row level security;

create policy "MFA payment/support admins can view payment orders"
  on public.admission_payment_orders
  for select
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER'])
  );

-- 3. Webhook Events Table (idempotent event_id deduplication)
create table if not exists public.admission_payment_events (
  id uuid primary key default gen_random_uuid(),
  event_id text not null unique,
  event_sequence int not null default 0,
  payment_order_id uuid references public.admission_payment_orders(id) on delete set null,
  gateway_order_id text not null default '',
  event_type text not null,
  payment_environment text not null default 'sandbox' check (payment_environment in ('sandbox', 'live')),
  payload_hash text not null,
  verification_result text not null check (verification_result in ('VALID', 'INVALID_SIGNATURE', 'EXPIRED_TIMESTAMP', 'MALFORMED')),
  processing_status text not null default 'RECEIVED' check (
    processing_status in ('RECEIVED', 'PROCESSED', 'DUPLICATE', 'FAILED', 'QUARANTINED')
  ),
  error_category text not null default '',
  retry_count int not null default 0,
  safe_summary jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

create index if not exists idx_payment_events_received_at
  on public.admission_payment_events (received_at desc);

create index if not exists idx_payment_events_order_id
  on public.admission_payment_events (payment_order_id);

alter table public.admission_payment_events enable row level security;

create policy "MFA senior admins can view payment events"
  on public.admission_payment_events
  for select
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN'])
  );

-- 4. Immutable Payment Audit Logs (append-only)
create table if not exists public.payment_audit_logs (
  id uuid primary key default gen_random_uuid(),
  payment_order_id uuid references public.admission_payment_orders(id) on delete set null,
  payment_reference text not null default '',
  actor_user_id uuid,
  actor_role text not null default 'SYSTEM',
  action text not null,
  old_status text not null default '',
  new_status text not null default '',
  reason text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_payment_audit_logs_created_at
  on public.payment_audit_logs (created_at desc);

create index if not exists idx_payment_audit_logs_order_id
  on public.payment_audit_logs (payment_order_id);

alter table public.payment_audit_logs enable row level security;

create policy "MFA senior admins can view payment audit logs"
  on public.payment_audit_logs
  for select
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN'])
  );

-- 5. One-Time Cryptographic Application Access Tokens (SHA-256 hashed)
create table if not exists public.admission_access_tokens (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  payment_order_id uuid not null unique references public.admission_payment_orders(id) on delete cascade,
  academic_session text not null,
  applying_class text not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  admission_application_id uuid references public.admission_applications(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.admission_access_tokens enable row level security;
-- Zero client policies: tokens are issued and consumed strictly by service_role.

-- 6. Admin Payment Alerts
create table if not exists public.payment_alerts (
  id uuid primary key default gen_random_uuid(),
  alert_key text not null unique,
  severity text not null check (severity in ('INFO', 'WARNING', 'CRITICAL')),
  title text not null,
  description text not null,
  payment_order_id uuid references public.admission_payment_orders(id) on delete set null,
  payment_reference text not null default '',
  status text not null default 'OPEN' check (status in ('OPEN', 'ACKNOWLEDGED', 'RESOLVED')),
  acknowledged_by uuid,
  acknowledged_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_payment_alerts_updated_at on public.payment_alerts;
create trigger trg_payment_alerts_updated_at
  before update on public.payment_alerts
  for each row execute function public.set_updated_at();

alter table public.payment_alerts enable row level security;

create policy "MFA payment admins can view payment alerts"
  on public.payment_alerts
  for select
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMISSION_OFFICER'])
  );

-- 7. Gateway Health Checks Log
create table if not exists public.payment_gateway_health_logs (
  id uuid primary key default gen_random_uuid(),
  environment text not null check (environment in ('sandbox', 'live')),
  health_status text not null check (
    health_status in ('OPERATIONAL', 'DEGRADED', 'UNAVAILABLE', 'CONFIG_MISSING', 'SANDBOX_ONLY')
  ),
  latency_ms int,
  error_summary text not null default '',
  checked_at timestamptz not null default now()
);

alter table public.payment_gateway_health_logs enable row level security;

create policy "MFA senior admins can view gateway health logs"
  on public.payment_gateway_health_logs
  for select
  to authenticated
  using (
    public.is_strict_aal2()
    and public.has_admin_role(array['SUPER_ADMIN', 'SCHOOL_ADMIN'])
  );

commit;
