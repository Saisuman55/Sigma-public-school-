# Final Staging Release Gate & Testing Report

**Date:** 2026-12-09  
**Release Decision:** **READY FOR STAGING ONLY** (Hold Production until staging DB, Redis, Turnstile, SMTP/Resend, and MFA checks are executed against an isolated staging environment).

---

## 1. PostCSS & Next.js Dependency Assessment
- **Next.js 15 Branch (`fix/outbox-consent-reconciliation` / `main`)**: `next@15.5.29` bundles `postcss@8.4.31` inside its tarball (`node_modules/next/node_modules/postcss`), while `@tailwindcss/postcss@4.3.5` and `vite@7.3.8` use `postcss@8.5.34`.
- **Advisories (`postcss <=8.5.22`)**: `GHSA-qx2v-qp2m-jg93`, `GHSA-6g55-p6wh-862q`, `GHSA-fxqj-rqcc-2cmp`, `GHSA-r28c-9q8g-f849`. **Reachability**: Low in this app—Next.js executes its internal PostCSS only at build time on static trusted project CSS (`src/app/globals.css`), never on untrusted user CSS at runtime.
- **Next.js 16.5.1 Migration Branch (`chore/nextjs-16-migration`, commit `3b05e25`, local-only)**:
  - `npm ls next postcss`: `next@16.5.1` → `postcss@8.5.23`; `npm audit --omit=dev` → **0 vulnerabilities**.
  - `tsc --noEmit`, `vitest run`, and `next build --turbopack` **passed**.
  - `eslint` (`eslint-config-next@16.5.1` flat config) flagged 5 React Compiler rules (`react-hooks/purity` in `AdminDisclosureClient.tsx`; `react-hooks/set-state-in-effect` in `AdminShell.tsx`, `AdmissionEnquiryForm.tsx`, `Header.tsx`, `Reveal.tsx`) and `middleware.ts` → `proxy.ts` deprecation warning.

---

## 2. Release Gate Matrix

| Check | Status | Notes |
| :--- | :--- | :--- |
| Lint, TypeScript, Vitest (32/32), Next.js 15 Build | **VERIFIED** | Passed on `fix/outbox-consent-reconciliation` after outbox, cron, media & doc updates. |
| RLS Policy Audit Across All 4 SQL Migrations | **VERIFIED** | Verified every permissive policy from `20261208000000_init.sql` was dropped & replaced; `20261209000004` adds `service_role` execute grant & `VERIFIED` gallery consent RLS. |
| Email Outbox, Cron & Media Route Unit Tests | **VERIFIED** | Mocked Vitest coverage for empty queue, claim error (`500`), lease-lost updates, Resend `403` `DEAD_LETTER`, `CRON_SECRET` `401`/`200`, `publishNow=false` staging default, and `DELETE` audit. |
| Playwright 4-Viewport QA (`360×800`, `390×844`, `768×1024`, `1440×900`) | **VERIFIED** | Zero horizontal overflow, zero broken images, reduced motion honored (run prior to backend-only hardening). |
| `@axe-core/playwright` WCAG 2.2 AA (Public + `/admin/login`) | **VERIFIED** | 0 violations after fixing `/admin/login` contrast & disclosure `tabIndex={0}`. |
| Client Bundle Secret Scan (`.next/static/`) | **VERIFIED** | Zero server secrets (`SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, etc.) in client chunks. |
| Next.js 16.5.1 Branch (`chore/nextjs-16-migration`) | **IMPLEMENTED** | Builds cleanly & clears `npm audit`; 5 React-Compiler lint items remain on that local-only branch. |
| Supabase Staging Migration, `auth_user_id` Backfill & Real JWT RLS | **PENDING** | No isolated staging Supabase project or Docker available in environment; `20261209000003` & `20261209000004` await staging apply. |
| Real TOTP MFA Enrollment & `aal1` vs `aal2` Browser Test | **PENDING** | Unit-tested via mocks; requires live staging Supabase Auth project. |
| Atomic Email Outbox Concurrency (`SKIP LOCKED`), Lease Expiry & Resend/SMTP | **PENDING** | Unit-tested via mocks; requires staging PostgreSQL + verified Resend domain/SMTP + `CRON_SECRET` + 5-min external scheduler decision. |
| Upstash Redis `429`/Outage & Cloudflare Turnstile Replay | **PENDING** | Unit-tested IP extraction; requires staging Redis & Turnstile credentials. |
| Live Private Staging Bucket Upload, Publish & Consent Withdrawal | **PENDING** | Magic-byte + `sharp` EXIF stripping & route handlers unit-tested; live bucket test requires staging Supabase. |
| Authenticated Admin Pages `axe-core` Scan | **PENDING** | Blocked on live staging `aal2` admin session. |
