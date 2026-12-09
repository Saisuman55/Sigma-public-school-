# Final Staging Release-Candidate Testing Report

**Date:** 2026-12-09  
**Branch:** `fix/outbox-consent-reconciliation`  
**Preview Alias:** `https://sigma-public-sc-git-fcc40f-saisumansamantaray184-9572s-projects.vercel.app`  
**Staging Supabase Ref:** `madipuyzaikxbhvtsgsn` (`ap-south-1`, PostgreSQL `17.12.0.002`)  
**Release Decision:** **NOT READY FOR PRODUCTION — READY FOR STAGING SIGN-OFF (pending operator credential rotation & live Turnstile widget submit test)**

---

## 1. Accessibility Findings (Before & After Fixes)
- **Before (`aada5ba`):** `/admin/enquiries` (0), `/admin/disclosure` (0), `/admin/notices` (1 serious `color-contrast`), `/admin/settings` (1 serious `color-contrast`) — caused by `text-[#5A6778]` on `#E4DDD0` (`4.26:1` < `4.5:1`).
- **Fix (`0d48551`):** Updated helper copy in `AdminNoticesClient.tsx` and `AdminSettingsClient.tsx` to `text-[#4A586E]` on `#E4DDD0` (`>= 4.5:1`), preserving `#102B52`, `#D9A441`, and `#FAF8F4`.
- **After (`f3fba44`, authenticated `@axe-core/playwright` WCAG 2.2 AA):**
  - `/admin/enquiries`: **0 violations** (`VERIFIED`)
  - `/admin/disclosure`: **0 violations** (`VERIFIED`)
  - `/admin/notices`: **0 violations** (`VERIFIED`)
  - `/admin/settings`: **0 violations** (`VERIFIED`)

---

## 2. Live Staging Verification Matrix

| Check | Status | Observed Evidence |
| :--- | :--- | :--- |
| Real-JWT Supabase RLS Matrix (`madipuyzaikxbhvtsgsn`) | **VERIFIED** | 15/15 checks passed using genuine `anon`, `AAL1`, `AAL2 CONTENT_EDITOR`, and `AAL2 SCHOOL_ADMIN` JWTs (`admission_enquiries`, `admin_users`, `notices_events`, `email_outbox`, `admin_audit_logs`, `gallery_items`). |
| Gallery Consent Lifecycle (Tests A–D on Preview + `madipuyzaikxbhvtsgsn`) | **VERIFIED** | Test A: `POST /api/admin/media` (`folder=gallery`, `publishNow=true`) forced into `private-staging` (anon GET denied); Test B: `AAL2 SCHOOL_ADMIN` approved & published to `school-media` (`200`); Test C: `CONTENT_EDITOR` blocked `403`; Test D: `WITHDRAW_CONSENT` removed origin object (`?bust=` failed; unbusted CDN `cf-cache-status=HIT` documented up to `max-age=60`). |
| Gallery Deletion Failure Handling (Test E) | **VERIFIED** (mocked) | `gallery-consent-workflow.test.ts` verified `500` abort when `storage.remove` fails without updating/deleting DB row. |
| Static `/public/school-assets/` Inventory | **VERIFIED** | `logo.jpg` (crest), `principal.jpg` (staff), and 25 static gallery files (`public/school-assets/gallery/gal1.jpg`–`gal25.jpg`, used by `src/lib/fallback-data.ts`) bypass `gallery_items` consent tracking when DB fallback triggers. |
| Enquiry Validation, Oversized Body, Cross-Origin & Idempotency | **VERIFIED** | Preview rejected invalid JSON (`400`), >16KB body (`413`), cross-origin (`403`), and staging DB rejected duplicate `idempotency_key` (`23505`). |
| Dual SMTP Outbox Delivery & Cron Auth (`/api/cron/email-outbox`) | **VERIFIED** | `401` on missing/wrong `CRON_SECRET`; `200` (`sentCount: 2`) delivering both `ADMIN_NOTIFICATION` and `PARENT_CONFIRMATION` via staging Gmail SMTP to `saisumansamantaray3@gmail.com`. |
| Upstash Redis `429` & Invalid Turnstile Rejection | **VERIFIED** | Invalid `turnstile_token` rejected with `400` on requests 0–4; Upstash Redis returned `429` on request 5. |
| Live Valid Turnstile Widget UI Submission (`/admissions`) | **NOT TESTED** | Playwright caught that `AdmissionEnquiryForm.tsx` did not render the Turnstile widget; client widget integration was added after the Preview run and awaits rebuild + human/browser verification. |
| Local Secret File Permissions & Separation | **VERIFIED** | `~/.config/sigma-staging-bypass` (`0600`, 32 chars) and `~/.config/sigma-staging-cron` (`0600`, 64 chars) are distinct and unexposed. |
| Staging Credential Rotation (Upstash, Turnstile, Gmail App Password) | **BLOCKED — OPERATOR ACTION REQUIRED** | Requires operator dashboard access to rotate Upstash REST token, Turnstile Secret Key, and `sigma-staging` Gmail App Password and update Preview env vars. |
| `npm run lint`, `npm run typecheck`, `npm test` (8 files, 42/42), `npm run build` | **VERIFIED** | Passed cleanly after final source edits (`AdmissionEnquiryForm.tsx`, `next.config.ts`, admin contrast fixes). |
| Production Isolation (`main`, Production Vercel, `ssjseephympahpwjdmjs`) | **VERIFIED** | `main` & `origin/main` unchanged at `a4d3303`; zero Production deploys or DB/env edits. |
