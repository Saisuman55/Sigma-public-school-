# Final Staging Release Gate & Testing Report

**Date:** 2026-12-09  
**Staging Project Ref:** `madipuyzaikxbhvtsgsn` (`Saisuman55's Project`, org `sigma-public-school-staging`, `ap-south-1`, PostgreSQL `17.12.0.002`)  
**Release Decision:** **READY FOR STAGING ONLY** (Hold Production until staging app deployment verifies live `aal2` MFA, Redis, Turnstile, Resend/SMTP, and external 5-min QStash cron).

---

## 1. PostCSS & Next.js Dependency Assessment
- **Next.js 15 Branch (`fix/outbox-consent-reconciliation` / `main`)**: `next@15.5.29` bundles `postcss@8.4.31` inside its tarball, while `@tailwindcss/postcss@4.3.5` and `vite@7.3.8` use `postcss@8.5.34`. Build-time static CSS only (`Low` reachability).
- **Next.js 16.5.1 Branch (`chore/nextjs-16-migration`, `3b05e25`, local-only)**: Cleared `npm audit --omit=dev` (`postcss@8.5.23`); 5 React-Compiler lint items + `middleware.ts` → `proxy.ts` remain.

---

## 2. Release Gate Matrix (Code-Level vs Live Staging `madipuyzaikxbhvtsgsn`)

| Check | Status | Scope & Notes |
| :--- | :--- | :--- |
| Staging Migrations (`20261208000000`–`20261209000005`) | **VERIFIED** | Applied cleanly to `madipuyzaikxbhvtsgsn` (`supabase db push --remote`); fixed `anon` `has_admin_role` `42501` error caught during live testing via `20261209000005_fix_anon_rls_select_policies.sql`. |
| Live Staging RLS (Anon, Ordinary User, Inactive Admin, AAL1 Admin) | **VERIFIED** | Tested with real JWTs on `madipuyzaikxbhvtsgsn`: anon sees `0` enquiries/admins and ONLY `VERIFIED`+`approved_by` gallery items; ordinary & inactive users blocked from enquiries/drafts; `aal1` admin can read own `admin_users` row for MFA onboarding and sees `0` enquiries/outbox. |
| Live Staging Outbox `service_role` Grant & `SKIP LOCKED` Concurrency | **VERIFIED** | `anon` & `authenticated` RPC calls rejected; 2 concurrent `service_role` workers claimed distinct outbox jobs (`SKIP LOCKED`) on `madipuyzaikxbhvtsgsn`. |
| Live Staging Storage (`private-staging` Denial, `school-media` Publish & Origin Removal) | **VERIFIED** | `private-staging` denied anon HTTP GET; `school-media` served `200`, and after `remove()`, origin download & cache-busted URL failed immediately (unbusted CDN edge returned `cf-cache-status=HIT`; `max-age=60, must-revalidate` configured). |
| `npm run lint`, `npm run typecheck`, `npm test` (8 files, 42/42), `npm run build` | **VERIFIED** | Code-level: all passed on `fix/outbox-consent-reconciliation`. |
| Playwright 4-Viewport QA & `@axe-core/playwright` (Public + `/admin/login`) | **VERIFIED** | Local build QA: 0 overflow, 0 broken images, 0 WCAG 2.2 AA violations on public + login. |
| Client Bundle Secret Scan (`.next/static/`) | **VERIFIED** | Local build QA: Zero server secrets in client chunks. |
| Next.js 16.5.1 Branch (`chore/nextjs-16-migration`) | **IMPLEMENTED** | Local-only branch builds cleanly; 5 React-Compiler lint items remain. |
| Live Vercel Production Environment Variables | **UNVERIFIED** | Not directly inspectable from local workspace. |
| Live `aal2` TOTP MFA Enrollment & Browser Admin Flow | **PENDING** | Requires staging Next.js runtime connected to `madipuyzaikxbhvtsgsn`. |
| Live Outbox Email Delivery (Verified Resend Domain / SMTP) & External 5-Min QStash Cron | **PENDING** | Requires staging provider credentials & operator approval of QStash schedule. |
| Live Upstash Redis `429`/Outage & Cloudflare Turnstile Replay | **PENDING** | Requires staging Redis & Turnstile credentials in staging app env. |
| Authenticated Admin Pages `axe-core` Scan | **PENDING** | Blocked on live staging `aal2` admin session. |
