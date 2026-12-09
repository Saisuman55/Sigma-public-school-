# Final Staging Release Gate & Testing Report

**Date:** 2026-12-09  
**Release Decision:** **READY FOR STAGING ONLY** (Hold Production until live staging Supabase storage, consent RLS, MFA, Redis, Turnstile, and email delivery tests pass).

---

## 1. PostCSS & Next.js Dependency Assessment
- **Next.js 15 Branch (`fix/outbox-consent-reconciliation` / `main`)**: `next@15.5.29` bundles `postcss@8.4.31` inside its tarball (`node_modules/next/node_modules/postcss`), while `@tailwindcss/postcss@4.3.5` and `vite@7.3.8` use `postcss@8.5.34`.
- **Advisories (`postcss <=8.5.22`)**: `GHSA-qx2v-qp2m-jg93`, `GHSA-6g55-p6wh-862q`, `GHSA-fxqj-rqcc-2cmp`, `GHSA-r28c-9q8g-f849`. **Reachability**: Low—build-time static CSS only.
- **Next.js 16.5.1 Branch (`chore/nextjs-16-migration`, commit `3b05e25`, local-only)**: Cleared `npm audit --omit=dev` (`postcss@8.5.23`); 5 React-Compiler lint findings + `middleware.ts` → `proxy.ts` remain.

---

## 2. Release Gate Matrix (Code-Level vs Live Staging)

| Check | Status | Scope & Notes |
| :--- | :--- | :--- |
| `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` | **VERIFIED** | Code-level: ESLint, `tsc --noEmit`, Next.js 15 Turbopack build, and **Vitest (8 files, 42/42 tests)** passed on `fix/outbox-consent-reconciliation`. |
| Static RLS Policy Audit Across All 4 SQL Migrations | **VERIFIED** | Code-level: Verified every permissive policy from `20261208000000_init.sql` was dropped & replaced; `20261209000004` adds `service_role` execute grant, `PENDING`-only editor insert, senior-admin-only update/delete, and strict `VERIFIED` + `approved_by` + `approved_at` + `consent_reference` + `consent_date` public read RLS. |
| Gallery Consent, `publishNow=true` Bypass Prevention & Withdrawal Logic | **VERIFIED** | Code-level (mocked Vitest): Verified `folder=gallery` ignores `publishNow=true`, ordinary editors cannot approve (`403`), future consent dates rejected (`400`), `WITHDRAWN` blocks re-publish (`409`), and storage deletion failure aborts with `500` without marking withdrawn or deleting DB row. |
| Email Outbox, Cron Auth & Concurrency Unit Tests | **VERIFIED** | Code-level (mocked Vitest): Verified empty queue, RPC claim error (`500`), lease-guarded `.eq("status","PROCESSING").eq("locked_by",...)` update failure, Resend `403` `DEAD_LETTER`, `CRON_SECRET` `401`/`200`, and concurrent `GET /api/cron/email-outbox` calls. |
| Playwright 4-Viewport QA (`360×800`, `390×844`, `768×1024`, `1440×900`) | **VERIFIED** | Local build QA: Zero horizontal overflow, zero broken images, reduced motion honored. |
| `@axe-core/playwright` WCAG 2.2 AA (Public + `/admin/login`) | **VERIFIED** | Local build QA: 0 violations on public pages and `/admin/login`. |
| Client Bundle Secret Scan (`.next/static/`) | **VERIFIED** | Local build QA: Zero server secrets in client chunks. |
| Next.js 16.5.1 Branch (`chore/nextjs-16-migration`) | **IMPLEMENTED** | Local-only branch builds cleanly; 5 React-Compiler lint items remain. |
| Live Vercel Production Environment Variables | **UNVERIFIED** | Not directly inspectable from local workspace without reading/modifying live project configuration. |
| Supabase Staging Migration (`20261209000003` + `20261209000004`) & Real JWT RLS (`anon`, `authenticated`, `aal1`, `aal2`, `service_role`) | **PENDING** | Live staging integration required (no isolated staging Supabase project or Docker in this environment). |
| Live Storage Bucket & Consent Lifecycle (Before Consent Denied -> Approved Public -> Withdrawn Inaccessible) | **PENDING** | Live staging Supabase Storage + CDN test required. |
| Real TOTP MFA Enrollment & `aal1` vs `aal2` Browser Test | **PENDING** | Live staging Supabase Auth required. |
| Live Outbox Concurrency (`SKIP LOCKED`), Lease Expiry, Verified Resend Domain / SMTP & External 5-Min Scheduler | **PENDING** | Live staging DB + provider credentials + external scheduler approval required. |
| Live Upstash Redis `429`/Outage & Cloudflare Turnstile Replay | **PENDING** | Live staging Redis & Turnstile credentials required. |
| Authenticated Admin Pages `axe-core` Scan | **PENDING** | Blocked on live staging `aal2` admin session. |
