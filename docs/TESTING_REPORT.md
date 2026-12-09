# Final Staging Release Gate & Testing Report

**Date:** 2026-12-09  
**Branch:** `fix/outbox-consent-reconciliation`  
**Preview Alias:** `https://sigma-public-sc-git-fcc40f-saisumansamantaray184-9572s-projects.vercel.app`  
**Staging Supabase Ref:** `madipuyzaikxbhvtsgsn` (`ap-south-1`, PostgreSQL `17.12.0.002`)  
**Release Decision:** **READY FOR STAGING ONLY** (Hold merge to `main` for operator review; fix 2 minor admin `color-contrast` items and activate QStash only after approval).

---

## 1. PostCSS & Next.js Dependency Assessment
- **Next.js 15 Branch (`fix/outbox-consent-reconciliation` / `main`)**: `next@15.5.29` bundles `postcss@8.4.31` inside its tarball, while `@tailwindcss/postcss@4.3.5` and `vite@7.3.8` use `postcss@8.5.34`. Build-time static CSS only (`Low` reachability).
- **Next.js 16.5.1 Branch (`chore/nextjs-16-migration`, `3b05e25`, local-only)**: Cleared `npm audit --omit=dev` (`postcss@8.5.23`); 5 React-Compiler lint items + `middleware.ts` → `proxy.ts` remain.

---

## 2. Release Gate Matrix (Code-Level + Live Preview & Staging `madipuyzaikxbhvtsgsn`)

| Check | Status | Scope & Observed Results |
| :--- | :--- | :--- |
| Vercel Preview Isolation & Deployment Protection | **VERIFIED** | 16 staging-only env vars scoped strictly to `Preview (fix/outbox-consent-reconciliation)`. Production vars untouched. Unauthenticated `/api/cron/email-outbox` returns `302` SSO redirect without `x-vercel-protection-bypass`; public pages return `200` with bypass. |
| Staging Migrations (`20261208000000`–`20261209000005`) | **VERIFIED** | Applied cleanly to `madipuyzaikxbhvtsgsn` (`supabase db push --remote`). |
| Live Staging RLS (Anon, Ordinary User, Inactive Admin, AAL1 Admin) | **VERIFIED** | Tested with real JWTs on `madipuyzaikxbhvtsgsn`: anon sees `0` enquiries/admins and ONLY `VERIFIED`+`approved_by` gallery items; ordinary & inactive users blocked; `aal1` admin sees own row for MFA onboarding and `0` enquiries/outbox. |
| Live `aal2` TOTP MFA Browser Login (`/admin/login` → `/admin/mfa` → `/admin/enquiries`) | **VERIFIED** | Tested in headless Chromium against Preview (`f90f7ca`): `aal1` redirected to `/admin/mfa` and blocked from `/admin/enquiries`; live TOTP enrollment & verification granted `aal2` access to `/admin/enquiries` (fixed `factorsData.all` stale-factor bug during live testing). |
| Live Cron Auth & Staging SMTP Email Delivery (`/api/cron/email-outbox`) | **VERIFIED** | Missing/wrong `CRON_SECRET` returned `401`; valid `CRON_SECRET` returned `200` (`claimed: 1, sentCount: 1, failedCount: 0, deadLetterCount: 0, updateErrorCount: 0`) delivering via staging Gmail SMTP to `saisumansamantaray3@gmail.com`. |
| Live Upstash Redis `429` Rate Limiting & Turnstile Rejection (`POST /api/enquiries`) | **VERIFIED** | Invalid payload returned `400`; invalid `turnstile_token` rejected with `400 ("Human verification failed...")` on requests 0–4 and Upstash Redis enforced `429 ("Too many enquiries submitted...")` on request 5. |
| Live Staging Storage (`private-staging` Denial, `school-media` Publish & Origin Removal) | **VERIFIED** | `private-staging` denied anon GET; `school-media` served `200`, and after `remove()`, origin download & cache-busted URL failed immediately (unbusted CDN edge returned `cf-cache-status=HIT` until `max-age=60, must-revalidate` expiry). |
| Authenticated Admin `@axe-core/playwright` WCAG 2.2 AA Scan | **VERIFIED** (2 minor issues) | `/admin/enquiries`: **0** violations; `/admin/disclosure`: **0** violations; `/admin/notices`: **1** `color-contrast` (serious); `/admin/settings`: **1** `color-contrast` (serious). |
| Public & `/admin/login` Playwright 4-Viewport + `axe-core` + Bundle Scan | **VERIFIED** | 0 overflow, 0 broken images, 0 WCAG 2.2 AA violations on public + login, 0 server secrets in `.next/static/`. |
| `npm run lint`, `npm run typecheck`, `npm test` (8 files, 42/42), `npm run build` | **VERIFIED** | All passed on `fix/outbox-consent-reconciliation`. |
| Upstash QStash Staging Scheduler (`*/15 * * * *` `GET`) | **PENDING** | Proposal documented in `docs/DEPLOYMENT_GUIDE.md`; intentionally not activated until operator approval. |
| Live Vercel Production Environment Variables | **UNVERIFIED** | Production `CRON_SECRET` / `UPSTASH_*` / `TURNSTILE_*` not modified or probed during staging gate. |
