# Security Implementation Overview

## 1. Admin Auth & MFA (`aal2`)
- `src/middleware.ts` validates the Supabase user session via `supabase.auth.getUser()`, verifies `admin_users` via immutable `auth_user_id = user.id` and `is_active = true`, and enforces `aal2` via `supabase.auth.mfa.getAuthenticatorAssuranceLevel()`.
- Unverified/unenrolled admins are restricted strictly to `/admin/mfa` (`src/app/admin/mfa/page.tsx`) and cannot read enquiries, settings, or disclosures.
- Every `/admin/*` page and `/api/admin/**` route independently executes `requireAdminPage()` / `requireAdminApi()` (`src/lib/auth/admin-guard.ts`).
- `src/lib/supabase/admin.ts` includes `import "server-only";`.

## 2. Admission Enquiry API (`src/app/api/enquiries/route.ts`) & Outbox
- **Origin & Fetch-Metadata Check**: `isTrustedSameOriginRequest()` blocks untrusted cross-site POSTs.
- **Bounded Streaming Body**: `readBoundedJsonBody(request, 16384)` prevents memory exhaustion even when `Content-Length` is spoofed or omitted.
- **Strict Zod Schema**: Rejects unknown fields (`.strict()`), validates Pre-Nursery–Class X, Indian mobile format, email, and DPDP consent.
- **Distributed Rate Limiting**: `src/lib/rate-limit.ts` uses Upstash Redis (`x-vercel-forwarded-for` preferred, IP-syntax validated) and fails closed (`503`) in production if Redis is unavailable.
- **Idempotency & Reference IDs**: Unique `idempotency_key` prevents duplicate records on network retry; reference numbers use 12 uppercase hex chars from `crypto.randomUUID()`.
- **Atomic Email Outbox**:
  - Enqueues notifications into `email_outbox`; `GET /api/cron/email-outbox` processes batches via `FOR UPDATE SKIP LOCKED` (`claim_email_outbox_jobs`), protected by `timingSafeEqual` on `CRON_SECRET`.
  - Migration `20261209000004_outbox_permissions_and_gallery_consent.sql` explicitly grants `EXECUTE` on `claim_email_outbox_jobs` to `service_role` while keeping `PUBLIC`, `anon`, and `authenticated` revoked.
  - Status updates are lease-guarded (`.eq("status", "PROCESSING").eq("locked_by", workerId).select("id").maybeSingle()`), claim failures are distinguished from empty queues (returning HTTP `500`), Resend `400`/`401`/`403`/`422` errors are classified as permanent (`DEAD_LETTER`), and batch logs are PII-free.
  - `vercel.json` runs daily at `0 2 * * *` (02:00 UTC) for Vercel Hobby compatibility; an external 5-minute scheduler (e.g. Upstash QStash or Supabase `pg_cron`+`pg_net`) is recommended for timely parent notifications.

## 3. Media, Gallery Consent & PDF Security (`src/lib/media-security.ts`, `/api/admin/media`)
- Rejects `image/svg+xml` and invalid magic-byte signatures.
- Re-encodes PNG/JPEG/WebP via `sharp` to strip EXIF/location metadata and enforce pixel bounds.
- `POST /api/admin/media` defaults `publishNow` to `"false"`, staging uploads in private `private-staging` until explicitly published to `school-media` or `public-disclosures`.
- `DELETE /api/admin/media` enforces AAL2 admin authorization, validates bucket/path traversal, removes the storage object, and records `DELETE_MEDIA` in `admin_audit_logs`.
- Migration `20261209000004` updates `"Public can read published gallery_items"` RLS policy to require `is_published = true AND consent_status = 'VERIFIED' AND approved_by IS NOT NULL`.

## 4. Transport & Browser Headers (`next.config.ts`)
- Configures `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Strict-Transport-Security`, `Permissions-Policy`, and progressive `Content-Security-Policy-Report-Only`.

## 5. Known Transitive Dependency Advisory
- `next@15.5.29` bundles `postcss@8.4.31` inside its published tarball (`node_modules/next/node_modules/postcss`), which triggers `npm audit` for `postcss <=8.5.22` (`GHSA-qx2v-qp2m-jg93`, `GHSA-6g55-p6wh-862q`, `GHSA-fxqj-rqcc-2cmp`, `GHSA-r28c-9q8g-f849`). Because Next.js only runs its internal PostCSS at build time on static project CSS, the vulnerable path is not reachable via untrusted user input.
- A separate `chore/nextjs-16-migration` branch (`3b05e25`) verified `next@16.5.1` (`postcss@8.5.23`, **0 `npm audit` vulnerabilities**, clean `tsc` + `vitest` + `next build`), with 5 React-Compiler ESLint rules and `middleware.ts` → `proxy.ts` migration remaining before merging.
