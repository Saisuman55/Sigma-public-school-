# Second-Stage Testing & Security Verification Report

**Date:** 2026-12-09  
**Runner:** Vitest 3.2.7 + `@axe-core/playwright` + Playwright + Next.js 15.5.29

---

## 1. Task 1 — PostCSS Dependency Investigation (`npm ls postcss`, `npm audit --omit=dev`)
- **Finding (`IMPLEMENTED` / `PENDING` Next.js 16 upgrade)**: `@tailwindcss/postcss@4.3.5` and `vite@7.3.8` already resolve to patched `postcss@8.5.34`, while `next@15.5.29` physically bundles `postcss@8.4.31` inside `node_modules/next/node_modules/postcss`.
- **Override Test**: Adding `"overrides": { "next": { "postcss": "^8.5.34" } }` triggers `npm error code ELSPROBLEMS` (`invalid: postcss@8.4.31`) because npm cannot cleanly override a tarball-bundled dependency. The override was reverted to keep the lockfile valid.
- **Recommendation**: Schedule a dedicated Next.js 16 (`next@16.5.1`) upgrade in a separate branch to clear `postcss <=8.5.22`. Note that Next.js uses its bundled PostCSS only at build time on static project CSS.

## 2. Automated Unit & Security Tests (`npm test` — 6 files, 21/21 passed)
- `src/__tests__/enquiry-validation.test.ts` (**6/6 passed**): Zod schema, Class XI/XII rejection, invalid mobile rejection, DPDP consent, `.strict()` unknown-key rejection, bounded 16 KB streaming body reader.
- `src/__tests__/csv-security.test.ts` (**3/3 passed**): Spreadsheet formula-injection neutralization (`=`, `+`, `-`, `@`, `\t`, leading whitespace) and double-quote escaping.
- `src/__tests__/media-security.test.ts` (**3/3 passed**): SVG rejection, PNG magic-byte + `sharp` re-encode verification, PDF `%PDF-` / `%%EOF` signature check.
- `src/__tests__/rate-limit-and-site-url.test.ts` (**3/3 passed**): `x-vercel-forwarded-for` trusted IP extraction, invalid IP syntax rejection, `NEXT_PUBLIC_SITE_URL` HTTPS production enforcement.
- `src/__tests__/admin-guard-and-middleware.test.ts` (**4/4 passed**): Anonymous/expired session (`401`), ordinary/inactive user (`UNLINKED_OR_INACTIVE`), `aal1` admin blocked (`403 MFA_REQUIRED`), `aal2` role enforcement.
- `src/__tests__/email-outbox.test.ts` (**2/2 passed**): `SENT` status on delivery and `DEAD_LETTER` transition on max retry exhaustion.

## 3. Accessibility & 4-Viewport Browser QA (`@axe-core/playwright`)
- **Viewports Verified (`360×800`, `390×844`, `768×1024`, `1440×900`)**: Zero horizontal overflow (`scrollWidth <= innerWidth`), zero broken images, reduced-motion honored, mobile drawer `Escape` close verified.
- **`axe-core` WCAG 2.0/2.1/2.2 AA**: Found and fixed 3 `color-contrast` nodes on `/admin/login` and 6 `scrollable-region-focusable` table wrappers on `/mandatory-public-disclosure` (`tabIndex={0}`). Re-verified **`AXE_ZERO_VIOLATIONS_CONFIRMED`**.
- **Client Bundle Secret Scan**: `grep` across `.next/static/` confirmed zero occurrences of `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `TURNSTILE_SECRET_KEY`, or `UPSTASH_REDIS_REST_TOKEN`.

## 4. Remaining External / Staging Verifications (**PENDING**)
- **Task 3 (Live Supabase RLS)**: Real `anon` / `aal1` / `aal2` JWT policy execution requires applying `20261209000003_security_hardening.sql` to an isolated Supabase staging project.
- **Task 4–6 (Live Outbox / Redis / Turnstile / Storage)**: Live SMTP, Upstash Redis (`429` / outage), Cloudflare Turnstile token replay, and Supabase Storage upload/staging/deletion require live staging credentials.
