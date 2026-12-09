# Hardening Changelog

## 2026-12-09
- **Database & RLS (`20261209000003_security_hardening.sql`)**:
  - Added `auth_user_id` unique identity linking with verified-email backfill.
  - Hardened `SECURITY DEFINER` helpers (`SET search_path = ''`, explicit `REVOKE/GRANT`).
  - Added strict `aal2` MFA RLS policies, `email_outbox` + `claim_email_outbox_jobs` RPC (`FOR UPDATE SKIP LOCKED`), `admin_audit_logs`, `private-staging` bucket, indexes, and `updated_at` triggers.
- **Auth & Guards**: Added `server-only` to `admin.ts`, `requireAdminPage`/`requireAdminApi` in `src/lib/auth/admin-guard.ts`, `/admin/mfa` TOTP flow, and `aal2` enforcement in `src/middleware.ts`.
- **Enquiry API & Outbox**: Added bounded streaming body reader, strict Zod schema, Upstash Redis distributed rate limiter (`x-vercel-forwarded-for`), Cloudflare Turnstile verification, atomic `idempotency_key`, UUID reference numbers, email-header sanitization, and cron outbox processor.
- **CMS & Media**: Added `/api/admin/media` (SVG rejection, magic-byte validation, `sharp` EXIF stripping, private staging), `/api/admin/enquiries` (paginated + formula-safe CSV), draft-by-default notices/gallery, and dynamic `logoUrl` on `AdmissionPopup`.
- **Headers, SEO & Accessibility**: Added HSTS, `Permissions-Policy`, `Content-Security-Policy-Report-Only`, canonical `getCanonicalSiteUrl()`, and `aria-pressed` filter buttons in `GalleryClient`.
