# Supabase Security & Migration Guide

## 1. Migration Sequence
Apply migrations strictly in timestamp order:
1. `supabase/migrations/20261208000000_init.sql`
2. `supabase/migrations/20261208000001_fix_admin_users_rls.sql`
3. `supabase/migrations/20261208000002_cbse_compliance_extensions.sql`
4. `supabase/migrations/20261209000003_security_hardening.sql`

> **Do NOT apply migrations to live production without reviewing unmatched `admin_users` rows first.**

## 2. Safe Administrator Identity Migration
- `admin_users.auth_user_id` (`uuid unique`) is backfilled **only** when `auth.users` has a single, confirmed (`email_confirmed_at IS NOT NULL`) account matching `email`.
- Unmatched or ambiguous rows remain `auth_user_id = NULL` and cannot access the CMS until a `SUPER_ADMIN` verifies and links them.
- All RLS policies and server guards authorize via `auth.uid() = auth_user_id`, never client-supplied email.

## 3. Roles & AAL2 MFA Enforcement
Supported roles: `SUPER_ADMIN`, `SCHOOL_ADMIN`, `ADMISSION_OFFICER`, `CONTENT_EDITOR`, `VIEWER` (plus backward-compatible `CMS_EDITOR`).
- `is_allowlisted_for_mfa()` permits `aal1` allowlisted admins to check their own `admin_users` row during `/admin/mfa` enrollment only.
- `has_admin_role(text[])` requires `public.is_aal2()` (`auth.jwt() ->> 'aal' = 'aal2'`) for **all** sensitive reads/writes (`admission_enquiries`, `school_settings`, `disclosure_info`, `notices_events`, `gallery_items`, `admin_audit_logs`, `storage.objects`).

## 4. Storage Buckets
- `private-staging` (`public = false`): AAL2 admin-only staging before approval; never call `getPublicUrl()`.
- `school-media` (`public = true`): Approved raster images (EXIF stripped, SVG rejected).
- `public-disclosures` (`public = true`): Approved CBSE PDFs.

## 5. SQL Verification Procedures (Non-Service-Role JWTs)
Test using `anon` and authenticated `aal1`/`aal2` user JWTs (never service-role):
1. `anon` `SELECT` on `admission_enquiries` → `0 rows` / permission denied.
2. Ordinary `authenticated` user `SELECT` on `admission_enquiries` → `0 rows`.
3. `aal1` admin `SELECT` on `admission_enquiries` → `0 rows` (blocked until MFA verified).
4. `aal2` active admin `SELECT` on `admission_enquiries` → returns rows.
5. `anon` `SELECT` on `notices_events` where `is_published = false` → `0 rows`.
