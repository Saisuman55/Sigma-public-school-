# Final Staging Closure & Independent Audit Remediation Report

**Date:** 2026-12-09  
**Branch:** `fix/outbox-consent-reconciliation` (`1a71439` + doc update)  
**Preview Alias:** `https://sigma-public-sc-git-fcc40f-saisumansamantaray184-9572s-projects.vercel.app` (latest Preview deployment `https://sigma-public-school-c05279dtf.vercel.app`)  
**Staging Supabase Ref:** `madipuyzaikxbhvtsgsn` (`ap-south-1`, PostgreSQL `17.12.0.002`)  
**Previous `main` / Production Note:** Per independent audit, `main` was previously updated to `38206d0` and deployed to `sigma-public-school.vercel.app` without Production Turnstile env vars (`TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `REQUIRE_TURNSTILE`). During this remediation pass, `main` was NOT modified; all fixes were applied and verified exclusively on `fix/outbox-consent-reconciliation` and staging Supabase `madipuyzaikxbhvtsgsn`.  
**Release Decision:** **NOT READY FOR PRODUCTION — READY FOR STAGING SIGN-OFF (pending Production Turnstile widget/env configuration, operator credential rotation, manual Turnstile submit test, and management decision on 25 static gallery files)**

---

## 1. Independent Audit Remediation & Regression Results (`1a71439`)

| Check | Status | Observed Evidence |
| :--- | :--- | :--- |
| Playwright E2E + Button/Route + Responsive + `axe-core` Suite (`e2e/*.spec.ts`) | **VERIFIED** | **29/29 passed** (`1.0m`) against live Preview (`c05279dtf`): 13 routes across 8 viewports (`320×640` to `1920×1080`), zero console/page errors, zero broken images, zero horizontal overflow, **0** critical/serious WCAG 2.2 AA violations, and authenticated AAL2 admin CRUD + Sign Out. |
| Atomic Enquiry + Outbox RPC (`20261209000006_audit_remediation.sql`) | **VERIFIED** | Applied to `madipuyzaikxbhvtsgsn`. `create_admission_enquiry_with_outbox` atomically persists `admission_enquiries` + `email_outbox` rows in one transaction and reconciles missing jobs on idempotent retry; `route.ts` reports actual `queued_count` (`QUEUED` / `NOT_CONFIGURED`). |
| Expired Final-Attempt Outbox Lease Recovery | **VERIFIED** | `claim_email_outbox_jobs` in `20261209000006` transitions expired `PROCESSING` rows with `attempts >= max_attempts` to `DEAD_LETTER`. |
| Production Turnstile Fail-Closed Default (`src/lib/turnstile.ts`) | **VERIFIED** | Fails closed when `TURNSTILE_SECRET_KEY` is missing in `VERCEL_ENV === "production"` (even if `REQUIRE_TURNSTILE` is unset). |
| Gallery Consent Withdrawal & Strict Date Validation (`src/app/api/admin/gallery/route.ts`) | **VERIFIED** | `WITHDRAW_CONSENT` tombstones/unpublishes the DB row FIRST (`storage_cleanup_pending` tracked) before storage deletion; strict calendar-date validator rejects impossible dates (`2026-02-30`). |
| Media DELETE Role/Path Hardening & Multipart Bounds (`src/app/api/admin/media/route.ts`, `20261209000006`) | **VERIFIED** | Public bucket `DELETE` restricted to `SUPER_ADMIN`/`SCHOOL_ADMIN`; `school-media/gallery/*` blocked on generic media `DELETE`; storage RLS updated in `20261209000006`; `Content-Length` + `file.size` bounded (`413`). |
| Notice Publish/Delete Feedback & Audit Metadata (`src/components/AdminNoticesClient.tsx`, `src/lib/auth/admin-guard.ts`) | **VERIFIED** | Sets `published_by` & `published_at`, verifies `.select("id")` affected rows, adds inline delete confirmation + accessible status/error feedback, and checks/logs `admin_audit_logs` insert errors. |
| `npm run lint`, `npm run typecheck`, `npm test` (8 files, 44/44), `npm run build` | **VERIFIED** | Passed cleanly with 0 errors/warnings after all code and test updates. |
| Preview Route Smoke Tests & Real-JWT RLS Matrix (`madipuyzaikxbhvtsgsn`) | **VERIFIED** | 15/15 real-JWT RLS checks (`anon`, `AAL1`, `AAL2 CONTENT_EDITOR`, `AAL2 SCHOOL_ADMIN`) + Gallery Consent Lifecycle + CDN Cache TTL (`65s` purge) verified on staging. |
| Manual Human Turnstile Form Submission | **NOT TESTED** | Requires human completion of Managed Turnstile on `/admissions` (CAPTCHAs are never bypassed). |
| Staging Credential Rotation (Upstash, Turnstile, Gmail App Password) | **BLOCKED — OPERATOR ACTION REQUIRED** | Requires operator dashboard rotation + Preview env var update. `~/.config/sigma-staging-bypass` (`0600`) and `~/.config/sigma-staging-cron` (`0600`) remain distinct. |

---

## 2. Static Public Gallery Image Privacy Audit & Remediation
- **Remediation (`b664b83`):** Emptied `FALLBACK_GALLERY = []` in `src/lib/fallback-data.ts` so neither `/` nor `/gallery` ever falls back to unverified static photographs when `gallery_items` is empty or unavailable.
- **Residual Risk:** `public/school-assets/gallery/gal1.jpg` through `gal25.jpg` (25 files, 4.6 MB total) remain directly reachable by static URL (`/school-assets/gallery/galN.jpg`) until school management reviews consent evidence and approves deletion or migration into `private-staging` → `gallery_items`.
- **Non-gallery static assets in `public/school-assets/`:** `logo.jpg` (125 KB, school emblem) and `principal.jpg` (61 KB, staff portrait).
