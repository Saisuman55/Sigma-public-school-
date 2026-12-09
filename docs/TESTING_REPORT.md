# Final Staging Closure & Privacy Remediation Report

**Date:** 2026-12-09  
**Branch:** `fix/outbox-consent-reconciliation` (`b664b83`)  
**Preview Alias:** `https://sigma-public-sc-git-fcc40f-saisumansamantaray184-9572s-projects.vercel.app` (latest Preview deployment `https://sigma-public-school-d5mtpdles.vercel.app`)  
**Staging Supabase Ref:** `madipuyzaikxbhvtsgsn` (`ap-south-1`, PostgreSQL `17.12.0.002`)  
**Release Decision:** **NOT READY FOR PRODUCTION — READY FOR STAGING CLOSURE SIGN-OFF (pending operator credential rotation, manual Turnstile submit test, and management decision on 25 static gallery files)**

---

## 1. Smoke Tests, Accessibility, RLS & Regression Results (`b664b83`)

| Check | Status | Observed Evidence |
| :--- | :--- | :--- |
| Preview Route Smoke Tests (9 routes) | **VERIFIED** | `/`, `/admissions`, `/gallery`, `/mandatory-public-disclosure`, `/admin/login` returned `200`; `/admin/mfa`, `/admin/enquiries`, `/admin/notices`, `/admin/settings` returned `307` → `/admin/login`. `/` and `/gallery` contain zero `/school-assets/gallery/gal*` references. |
| Authenticated `@axe-core/playwright` (all 4 admin routes) | **VERIFIED** | **0** WCAG 2.2 AA violations on `/admin/enquiries`, `/admin/disclosure`, `/admin/notices`, and `/admin/settings`. |
| Real-JWT Supabase RLS Matrix (`madipuyzaikxbhvtsgsn`) | **VERIFIED** | 15/15 checks passed across `anon`, `AAL1`, `AAL2 CONTENT_EDITOR`, and `AAL2 SCHOOL_ADMIN`. |
| Gallery Consent Lifecycle (Tests A–D) & Failure Handling (Test E) | **VERIFIED** | Tests A–D verified live on Preview + `madipuyzaikxbhvtsgsn`; Test E (`500` abort on storage delete failure) verified in `gallery-consent-workflow.test.ts`. |
| CDN Cache TTL Propagation After Consent Withdrawal | **VERIFIED** | Measured on `school-media`: `t=0s` `?bust=` returned `400`, unbusted returned `200` (`cf-cache-status=HIT`, `cache-control: public, max-age=60, must-revalidate`); at `t=65s` unbusted returned `400` (`cf-cache-status=BYPASS`). |
| Enquiry Validation, Oversized Body, Cross-Origin & Idempotency | **VERIFIED** | Preview rejected `{}` (`400`), >16KB body (`413`), cross-origin (`403`), and staging DB rejected duplicate `idempotency_key` (`23505`). |
| Cron Auth & Dual Staging SMTP Delivery (`/api/cron/email-outbox`) | **VERIFIED** | `401` without/wrong secret; `200` (`sentCount: 2`: `ADMIN_NOTIFICATION` + `PARENT_CONFIRMATION`) via staging Gmail SMTP to `saisumansamantaray3@gmail.com`. |
| Upstash Redis `429` & Invalid Turnstile Rejection | **VERIFIED** | Invalid `turnstile_token` rejected `400` on requests 0–4; Upstash Redis returned `429` on request 5. |
| `/admissions` Turnstile Widget Render | **VERIFIED** (widget load) | `challenges.cloudflare.com/turnstile/v0/api.js` script loaded on `/admissions` with zero app/CSP console errors. |
| Manual Human Turnstile Form Submission | **NOT TESTED** | Requires human completion of Managed Turnstile on Preview `/admissions` (we never bypass CAPTCHAs). |
| Staging Credential Rotation (Upstash, Turnstile, Gmail App Password) | **BLOCKED — OPERATOR ACTION REQUIRED** | Requires operator dashboard rotation + Preview env var update. `~/.config/sigma-staging-bypass` (`0600`) and `~/.config/sigma-staging-cron` (`0600`) remain distinct. |
| `npm run lint`, `npm run typecheck`, `npm test` (8 files, 42/42), `npm run build` | **VERIFIED** | Passed cleanly on `b664b83`. |
| Production Isolation (`main`, Production Vercel, `ssjseephympahpwjdmjs`) | **VERIFIED** | `main` & `origin/main` unchanged at `a4d3303`; Production untouched. |

---

## 2. Static Public Gallery Image Privacy Audit & Remediation
- **Remediation (`b664b83`):** Emptied `FALLBACK_GALLERY = []` in `src/lib/fallback-data.ts` so neither `/` nor `/gallery` ever falls back to unverified static photographs when `gallery_items` is empty or unavailable.
- **Residual Risk:** `public/school-assets/gallery/gal1.jpg` through `gal25.jpg` (25 files, 4.6 MB total) remain directly reachable by static URL (`/school-assets/gallery/galN.jpg`) until school management reviews consent evidence and approves deletion or migration into `private-staging` → `gallery_items`.
- **Non-gallery static assets in `public/school-assets/`:** `logo.jpg` (125 KB, school emblem) and `principal.jpg` (61 KB, staff portrait).
