# Deployment Guide — Sigma Public School

## 1. Required Environment Variables & Local Key Audit
See `.env.example` for the full list:
- **Core Site**: `NEXT_PUBLIC_SITE_URL` (`https://...` in production), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- **Rate Limiting**: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (required in production; `/api/enquiries` fails closed with `503` if missing/unreachable).
- **Bot Protection**: `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `REQUIRE_TURNSTILE`.
- **Email & Outbox Cron**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` (or `SMTP_PASS`), `SMTP_FROM`, `SCHOOL_ENQUIRY_EMAIL` (or `ADMIN_NOTIFICATION_EMAIL`), `RESEND_API_KEY`, `CRON_SECRET`.

### Local `.env.local` Key Presence Audit (No Secret Values Logged)
- **Confirmed present locally**: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `SMTP_USER`, `SMTP_PASS`, `ADMIN_NOTIFICATION_EMAIL`.
- **Missing locally (must be verified in Vercel Project Settings for Staging/Production)**: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `CRON_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_PASSWORD`, `SMTP_FROM`, `SCHOOL_ENQUIRY_EMAIL`.
- Note: Production Vercel environment variables were not modified or directly inspected during this local audit (`UNVERIFIED` in live Vercel dashboard until checked by maintainer).

## 2. Database Migration & Admin Onboarding
1. Apply `supabase/migrations/20261209000003_security_hardening.sql` followed by `supabase/migrations/20261209000004_outbox_permissions_and_gallery_consent.sql` to your **isolated Supabase staging** database first:
   - `20261209000004` explicitly grants `EXECUTE` on `public.claim_email_outbox_jobs(text, int, int)` to `service_role` (while keeping `PUBLIC`, `anon`, and `authenticated` revoked).
   - `20261209000004` enforces `is_published = true AND consent_status = 'VERIFIED' AND approved_by IS NOT NULL` on public `gallery_items` reads.
2. Verify that all legitimate administrators have `auth_user_id` populated (`SELECT email, auth_user_id, role, is_active FROM public.admin_users;`).
3. On next login at `/admin/login`, each administrator is directed to `/admin/mfa` to enroll/verify TOTP MFA (`aal2`) before accessing CMS data.

## 3. Email Outbox Scheduling & External 5-Minute Scheduler Comparison
- **Current `vercel.json` configuration**: `{ "path": "/api/cron/email-outbox", "schedule": "0 2 * * *" }` (daily at `02:00 UTC` / `07:30 IST`).
- **Why daily**: Vercel Hobby supports at most **one** cron execution per day per cron job (within the scheduled hour, not exact-minute, no automatic retries). A 24-hour queue delay is **not suitable** as the long-term SLA for parent admission enquiries.

### External 5-Minute Scheduler Comparison (Not Activated — Requires Staging Verification & Approval)

| Option | Min Interval | Free Tier / Pricing | Retry Behaviour | Custom `Authorization` Header | Monitoring & Complexity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **A. Supabase Cron (`pg_cron` + `pg_net`)** | 1 minute (`*/5 * * * *` supported) | Included on Supabase Free/Pro (subject to project pause on idle Free tier) | `pg_net` logs HTTP responses in `net._http_response`; retries handled by outbox DB state | Yes (`headers := '{"Authorization":"Bearer ..."}'` stored in Supabase Vault) | Low infra footprint, runs inside DB; requires Supabase Vault secret setup |
| **B. Upstash QStash** | 1 minute (`*/5 * * * *` supported) | Free tier (up to 500 messages/day, schedules supported); pay-as-you-go beyond | Built-in exponential backoff retries + DLQ | Yes (`Upstash-Forward-Authorization: Bearer <CRON_SECRET>`) + request signature verification | Best delivery visibility & retry dashboard; zero DB Vault config |
| **C. External HTTPS Cron (e.g. cron-job.org)** | 1 minute (`*/5 * * * *` supported) | Free tier available | Limited retries; disables job after repeated consecutive failures | Yes (`Authorization: Bearer <CRON_SECRET>`) | Simple web UI; introduces external third-party uptime dependency |
| **D. Upgrade Vercel to Pro** | 1 minute | Pro plan monthly per-seat billing | Native Vercel invocation; outbox handles retries | Native `CRON_SECRET` header injection | Simplest native setup if Pro is already chosen |

### Upstash QStash Staging Configuration Proposal (Not Activated — Requires Staging URL & Approval)
- **Endpoint:** `GET https://<STAGING_NEXT_PUBLIC_SITE_URL>/api/cron/email-outbox`
- **Method:** Explicitly **`GET`** (QStash schedules default to `POST`; must override to `GET`).
- **Schedule:** `*/15 * * * *` (UTC — 96 invocations/day, keeping staging + production safely under Upstash QStash Free tier's 500 messages/day quota).
- **Headers:** `Upstash-Forward-Authorization: Bearer <CRON_SECRET>` (stored in QStash/Vercel secrets; never in URLs, logs, or Git).
- **Retries & Monitoring:** Configure `Upstash-Retries: 3` (exponential backoff) and a QStash Failure Callback / Dead-Letter Queue alert; overlapping or retried invocations are safe due to `FOR UPDATE SKIP LOCKED` + lease-guarded updates.
- **Terms-of-Use Note (Non-Legal Flag)**: Review Vercel Hobby's personal/non-commercial usage terms to confirm whether an official school website and admissions portal requires Vercel Pro regardless of cron frequency.
- **Resend HTTP 403 Root Cause & SMTP Delivery**:
  - Earlier production logs showed `Resend returned status 403` when using the unverified fallback sender (`onboarding@resend.dev`) or an unverified sending domain/API key scope.
  - Before relying on Resend in staging/production, verify the school's sending domain in Resend and configure `SMTP_FROM` to use that verified domain (or configure `SMTP_HOST`/`SMTP_PORT`/`SMTP_USER`/`SMTP_PASSWORD`).
  - `enquiry-email.ts` now classifies HTTP `400`, `401`, `403`, and `422` from Resend as `permanentFailure: true` (`DEAD_LETTER`) so misconfigured credentials do not retry indefinitely.
  - SMTP/email delivery provides **at-least-once** semantics with `FOR UPDATE SKIP LOCKED`, lease expiration (`120s`), exponential backoff, and `DEAD_LETTER` caps.

## 4. Git Branch Reconciliation State
- `main` (`origin/main`): `38206d0a8dcc421c39863b5de6d90824b81d1e87` (deployed to Production `sigma-public-school.vercel.app` prior to the independent audit; **note:** Production Vercel env vars currently lack `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, and `REQUIRE_TURNSTILE`, so configure a Production Turnstile widget before promoting further changes).
- `feat/security-hardening-next15`: local-only at `55cc660` (ancestor of `main`).
- `chore/nextjs-16-migration`: local-only at `3b05e25` (Next.js 16.5.1 branch, not pushed to `origin`).
- `fix/outbox-consent-reconciliation`: active remediation branch ahead of `main` with `20261209000006_audit_remediation.sql`, atomic enquiry+outbox RPC, fail-closed Production Turnstile default, gallery consent/media DELETE hardening, notice CRUD feedback, and committed Playwright E2E suite.

## 5. Pre-Production Staging Gate Checklist
1. Apply all migrations through `20261209000006_audit_remediation.sql` to staging (`madipuyzaikxbhvtsgsn`) first, then to Production (`ssjseephympahpwjdmjs`) only during an approved release window.
2. Audit `admin_users` rows (`auth_user_id IS NULL` or duplicate/unconfirmed emails) and verify RLS with real `anon`, `authenticated`, `aal1`, `aal2`, and `service_role` JWTs.
3. Configure Production-only `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `REQUIRE_TURNSTILE=true` (for the actual production domain), `UPSTASH_REDIS_REST_URL`/`TOKEN`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`, and verified Resend/SMTP credentials before promoting `fix/outbox-consent-reconciliation` to `main`.
