# Sigma Public School — Production Technical & Security Audit

**Audit Date:** 2026-12-09  
**Scope:** Next.js 15 App Router public website, `/api/enquiries`, `/admin/*` CMS, Supabase PostgreSQL/Auth/Storage, Vercel deployment (`bom1`).

---

## 1. Confirmed Defects & Security Risks

### Critical / High
1. **Email-Based Admin Identity (`supabase/schema.sql`, `src/middleware.ts`)**:
   - `admin_users` authorization matches `lower(auth.jwt() ->> 'email')` rather than immutable `auth.uid()` / `auth_user_id`.
   - `SECURITY DEFINER` helpers (`is_school_admin`, `is_super_admin`) lack `SET search_path = ''` and explicit `REVOKE ALL ... FROM PUBLIC, anon` / `GRANT EXECUTE ... TO authenticated`.
2. **Missing MFA (`aal2`) Enforcement (`src/middleware.ts`, `src/app/admin/**`, RLS)**:
   - Allowlisted admins can access all enquiries, settings, and disclosures with `aal1` (password-only) without enrolling or verifying TOTP MFA.
3. **In-Memory Rate Limiter & Unbounded Enquiry Body (`src/app/api/enquiries/route.ts`)**:
   - `ipHits = new Map<string, number[]>()` does not share state across Vercel serverless instances.
   - `request.json()` reads unbounded request bodies; `x-forwarded-for` is trusted without preferring `x-vercel-forwarded-for` or validating IP syntax.
   - No idempotency key deduplication, no Turnstile CAPTCHA verification, no same-origin / Fetch-Metadata checks, and only 3-byte (`6` hex) reference numbers.
4. **Unreliable Inline Email Delivery (`src/app/api/enquiries/route.ts`, `src/lib/enquiry-email.ts`)**:
   - Emails are sent inline via `Promise.all`; transient SMTP/provider failures are not retried via a DB-backed outbox, and `DEFAULT_ENQUIRY_ADMIN_EMAIL` was hardcoded.
   - Outgoing email headers lack explicit CR/LF header-injection sanitization.
5. **Unsafe Media & SVG Upload Pipeline (`src/lib/media-upload.ts`, `AdminDisclosureClient.tsx`)**:
   - `ALLOWED_IMAGE_TYPES` includes `image/svg+xml` (stored XSS risk if served inline).
   - Trusts client `file.type` and filename extension without magic-byte verification, raster re-encoding / EXIF location stripping, or private staging before admin approval.
6. **Service-Role Guard & Server Authorization (`src/lib/supabase/admin.ts`, `src/app/admin/**`)**:
   - `createServiceRoleClient()` lacks `import "server-only";`.
   - Admin mutations happen directly from browser components without dedicated server-side `/api/admin/**` AAL2-checked endpoints or audit logs.

### Medium / Operational
7. **Notices Default to Published (`src/components/AdminNoticesClient.tsx`)**:
   - Newly created notices default to `is_published: true` instead of draft (`false`), bypassing review.
8. **Gallery Consent & Photo-Removal Workflow (`supabase/schema.sql`, `AdminNoticesClient.tsx`)**:
   - Missing explicit `consent_status`, `consent_reference`, `consent_date`, `approved_by`, and `approved_at` columns.
9. **Admin Enquiries Client Pagination & CSV Injection (`src/components/AdminEnquiriesClient.tsx`)**:
   - Loads all enquiries at once without server-side pagination; CSV export lacks spreadsheet formula-injection escaping (`=`, `+`, `-`, `@`, `\t`, `\r`).
10. **Security Headers, Canonical URLs & Accessibility (`next.config.ts`, `src/app/layout.tsx`, `src/app/sitemap.ts`, `src/app/robots.ts`, `GalleryClient.tsx`)**:
    - Missing `Strict-Transport-Security`, `Content-Security-Policy-Report-Only`, and `Permissions-Policy`.
    - `sitemap.ts`, `robots.ts`, and `layout.tsx` fall back to `http://localhost:3000`.
    - `AdmissionPopup` on `src/app/page.tsx` does not pass `settings.logo_url` dynamically.
    - `GalleryClient.tsx` uses `role="tablist"`/`role="tab"` for category filter buttons rather than `aria-pressed`.

---

## 2. Files Scheduled for Modification / Creation
- **Migrations & Docs**: `supabase/migrations/20261209000003_security_hardening.sql`, `docs/*.md`, `.env.example`, `README.md`.
- **Auth & Core Libs**: `src/lib/supabase/admin.ts`, `src/lib/auth/admin-guard.ts`, `src/lib/validation/enquiry.ts`, `src/lib/rate-limit.ts`, `src/lib/turnstile.ts`, `src/lib/enquiry-email.ts`, `src/lib/media-upload.ts`, `src/lib/csv.ts`, `src/lib/site-url.ts`.
- **Middleware, APIs & Cron**: `src/middleware.ts`, `src/app/api/enquiries/route.ts`, `src/app/api/cron/email-outbox/route.ts`, `src/app/api/admin/**`, `vercel.json`.
- **CMS & Public UI**: `src/app/admin/**`, `src/components/Admin*`, `src/components/AdmissionEnquiryForm.tsx`, `src/components/AdmissionPopup.tsx`, `src/components/GalleryClient.tsx`, `next.config.ts`, `src/app/layout.tsx`, `src/app/sitemap.ts`, `src/app/robots.ts`.
- **Tests**: `vitest.config.ts`, `src/__tests__/**`.
