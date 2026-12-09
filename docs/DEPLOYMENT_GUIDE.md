# Deployment Guide — Sigma Public School

## 1. Required Environment Variables
See `.env.example` for the full list:
- **Core Site**: `NEXT_PUBLIC_SITE_URL` (`https://...` in production), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- **Rate Limiting**: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (required in production; `/api/enquiries` fails closed with `503` if missing/unreachable).
- **Bot Protection**: `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `REQUIRE_TURNSTILE`.
- **Email & Outbox Cron**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `SCHOOL_ENQUIRY_EMAIL`, `CRON_SECRET`.

## 2. Database Migration & Admin Onboarding
1. Apply `supabase/migrations/20261209000003_security_hardening.sql` to Supabase PostgreSQL after verifying existing `admin_users` rows.
2. Verify that all legitimate administrators have `auth_user_id` populated (`SELECT email, auth_user_id, role, is_active FROM public.admin_users;`).
3. On next login at `/admin/login`, each administrator will be directed to `/admin/mfa` to enroll/verify TOTP MFA (`aal2`) before accessing CMS data.

## 3. Vercel Cron Jobs (`vercel.json`)
- `/api/cron/email-outbox` runs every 5 minutes (`*/5 * * * *` UTC) and requires `Authorization: Bearer <CRON_SECRET>` set in Vercel Environment Variables.
- Confirm your Vercel plan supports 5-minute cron frequency (or adjust schedule in `vercel.json` to match your plan tier).
- Note: SMTP cannot guarantee exactly-once delivery across network timeouts; the outbox provides reliable **at-least-once** delivery with `FOR UPDATE SKIP LOCKED` locking, stable `messageId` headers, exponential backoff, and `DEAD_LETTER` caps.

## 4. Pre-Production Staging Gate Checklist
1. Create an isolated Supabase staging project and apply `supabase/migrations/20261209000003_security_hardening.sql`.
2. Audit `admin_users` rows (`auth_user_id IS NULL` or duplicate/unconfirmed emails) and verify RLS with real `anon`, `authenticated`, `aal1`, and `aal2` JWTs.
3. Configure staging `UPSTASH_REDIS_REST_URL`/`TOKEN`, `TURNSTILE_SECRET_KEY`/`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`, and SMTP credentials, then run end-to-end staging tests before promoting to `main`.
