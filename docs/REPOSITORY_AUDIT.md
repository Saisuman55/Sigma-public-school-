# Complete Repository Audit Report — Sigma Public School

**Repository:** `Saisuman55/Sigma-public-school-`  
**Audit Branch:** `fix/outbox-consent-reconciliation`  
**Staging Supabase Project:** `madipuyzaikxbhvtsgsn` (`ap-south-1`, PostgreSQL `17.12.0.002`)

---

## 1. Executive Summary
A full-stack, security, accessibility, responsive, and button-by-button browser audit was executed across all 12 public routes, 7 admin routes, 5 API route handlers, and 23 UI components. All reproducible software defects discovered during live Preview & Staging verification were fixed with minimal diffs and verified via Vitest (42/42), Playwright E2E, `@axe-core/playwright`, and real-JWT Supabase RLS tests.

## 2. Repository Structure & 3. Architecture Overview
- **Framework:** Next.js 15 App Router (`next@15.5.29`, React 19, TypeScript strict, Tailwind CSS 4).
- **Backend:** Supabase PostgreSQL + Auth (TOTP MFA `aal2`) + Storage (`private-staging`, `school-media`, `public-disclosures`).
- **Protection & Reliability:** Upstash Redis distributed rate limiting (`x-vercel-forwarded-for`), Cloudflare Turnstile bot protection, Next.js `after()` asynchronous outbox processing (`FOR UPDATE SKIP LOCKED`), and `CRON_SECRET` scheduled worker.

## 4. Route Inventory & 5. Component Inventory
- **Public Pages (12):** `/`, `/about`, `/academics`, `/activities`, `/admissions`, `/contact`, `/facilities`, `/gallery`, `/mandatory-public-disclosure`, `/news`, `/privacy-policy`, `/terms` (+ `robots.ts`, `sitemap.ts`, 404).
- **Admin Pages (7):** `/admin`, `/admin/login`, `/admin/mfa`, `/admin/enquiries`, `/admin/notices`, `/admin/disclosure`, `/admin/settings`.
- **API Endpoints (5):** `POST /api/enquiries`, `GET /api/cron/email-outbox`, `PATCH /api/admin/enquiries`, `POST/PATCH/DELETE /api/admin/gallery`, `POST/DELETE /api/admin/media`.
- **Components (23):** All 23 components under `src/components/*.tsx` are actively imported and used (0 dead/unused components).

## 6. Button & Interaction Inventory
See [BUTTON_AND_FEATURE_AUDIT.md](file:///Users/saisumansamantaray/school%20website/docs/BUTTON_AND_FEATURE_AUDIT.md) for the complete control-by-control matrix.

## 7. Functional, 8. Admin, 9. Form & 10. API Findings
- **Fixed:** `POST /api/admin/media` serverless `sharp` linux-x64 load crash (`serverExternalPackages` + `outputFileTracingIncludes` in `next.config.ts`).
- **Fixed:** `/admin/mfa` stale unverified TOTP factor collision on reload (`factorsData.all` cleanup in `src/app/admin/mfa/page.tsx`).
- **Fixed:** `AdmissionEnquiryForm.tsx` missing Cloudflare Turnstile widget rendering (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`).
- **Fixed:** `POST /api/enquiries` latency reduced by moving `enqueueEnquiryEmails` + `processEmailOutboxBatch` into Next.js `after()`.
- **Fixed:** `email-outbox.ts` now uses the full Royal Navy + Gold + Warm Paper HTML templates from `enquiry-email.ts`.

## 11. Database/RLS & 12. Auth/MFA Findings
- **Fixed (`20261209000004`):** Explicit `EXECUTE` grant on `claim_email_outbox_jobs` to `service_role`; strict `VERIFIED` + `approved_by` + `approved_at` + `consent_reference` + `consent_date` gallery RLS; `CONTENT_EDITOR` restricted to `PENDING` drafts only.
- **Fixed (`20261209000005`):** Split `anon` public `SELECT` policies on `notices_events` and `gallery_items` from `has_admin_role()` calls, resolving `42501` permission errors for anonymous visitors.
- **Verified:** 15/15 real-JWT RLS checks passed across `anon`, `AAL1`, `AAL2 CONTENT_EDITOR`, and `AAL2 SCHOOL_ADMIN`.

## 13. Image & Consent Privacy Findings
- **Fixed:** Removed all 25 unverified static files (`public/school-assets/gallery/gal1.jpg`–`gal25.jpg`) from `FALLBACK_GALLERY = []` (`src/lib/fallback-data.ts`).
- **Measured CDN Behavior:** `school-media` uses `max-age=60, must-revalidate`; origin deletion takes effect immediately on `?bust=` URLs and within 65s on unbusted CDN edge caches.
- **Residual Risk:** `public/school-assets/gallery/gal1.jpg`–`gal25.jpg` remain directly accessible by static URL until school management approves removal or consent migration.

## 14. Security, 15. Accessibility, 16. Responsive & 17. Performance Findings
- **Accessibility:** Fixed `#5A6778` → `#4A586E` contrast on `#E4DDD0` in `AdminNoticesClient.tsx` and `AdminSettingsClient.tsx`. All 12 public routes, `/admin/login`, and all 4 admin routes pass `@axe-core/playwright` WCAG 2.2 AA with **0 critical/serious violations**.
- **Responsive:** Verified 0 horizontal overflow and 0 broken images across all 8 viewports (`320×640` through `1920×1080`) in Chromium. (Firefox and WebKit engines are not installed in this environment.)
- **Performance:** Removed blocking SMTP & outbox DB calls from `POST /api/enquiries` via `after()`.

## 18. Dependency Findings
- `next@15.5.29` bundles `postcss@8.4.31` internally (build-time static CSS only; Next.js 16.5.1 migration remains isolated on local branch `chore/nextjs-16-migration`).

## 19. Critical Defects, 20. Fixes Implemented, 21. Outstanding Issues & 22. Recommendations
- **Outstanding Operator Actions:**
  1. Rotate exposed staging credentials (`Upstash REST token`, `Turnstile Secret Key`, `sigma-staging` Gmail App Password).
  2. Perform one manual human Turnstile submission on Preview `/admissions`.
  3. Decide on deletion/migration of the 25 static `public/school-assets/gallery/gal*.jpg` files.
