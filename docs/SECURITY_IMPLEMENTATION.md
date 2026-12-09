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
  - Status updates are lease-guarded (`.eq("status", "PROCESSING").eq("locked_by", workerId).select("id").maybeSingle()`), claim failures return HTTP `500`, Resend `400`/`401`/`403`/`422` errors are classified as permanent (`DEAD_LETTER`), transient/rate-limit errors remain retryable with exponential backoff, and batch logs are PII-free.
  - **At-Least-Once Semantics**: If SMTP/Resend succeeds just before a network/DB failure updating the outbox row, a duplicate send can occur after lease expiry (`120s`).
  - `vercel.json` runs daily at `0 2 * * *` (02:00 UTC) for Vercel Hobby compatibility; an external 5-minute scheduler is recommended before production launch.

## 3. Storage Buckets, Gallery Consent & Media Security (`src/lib/media-security.ts`, `/api/admin/media`, `/api/admin/gallery`)
- **Bucket Visibility**: `private-staging` is private (`public = false`). `school-media` and `public-disclosures` are public buckets (`public = true`), meaning direct public URLs bypass Storage RLS once an object is placed there.
- **Mandatory Staging for Gallery Photographs**: `POST /api/admin/media` rejects `image/svg+xml`, validates magic bytes, re-encodes PNG/JPEG/WebP via `sharp` (stripping EXIF metadata), and **forces `folder === "gallery"` uploads into `private-staging` even if `publishNow=true` is passed**. Only `branding` (logo/principal portrait) or `disclosures` PDFs may publish directly when `publishNow=true`.
- **Consent & Senior Admin Approval Gate**:
  - `CONTENT_EDITOR` / `CMS_EDITOR` can only create `PENDING` drafts (`is_published = false`, `approved_by = null`, `approved_at = null`) via `POST /api/admin/gallery` and RLS.
  - Only `SUPER_ADMIN` and `SCHOOL_ADMIN` can execute `PATCH /api/admin/gallery` (`APPROVE_AND_PUBLISH`), which validates non-empty `consentReference` and non-future `consentDate`, moves the object from `private-staging` to `school-media`, sets `consent_status = 'VERIFIED'`, `approved_by`, `approved_at`, `is_published = true`, and logs `PUBLISH_GALLERY_ITEM`.
  - Migration `20261209000004` requires `is_published = true AND consent_status = 'VERIFIED' AND consent_reference <> '' AND consent_date IS NOT NULL AND approved_by IS NOT NULL AND approved_at IS NOT NULL` for public `gallery_items` reads.
- **Consent Withdrawal & Deletion**:
  - `PATCH /api/admin/gallery` (`WITHDRAW_CONSENT`) and `DELETE /api/admin/gallery` remove the public object from `school-media` and any staged file from `private-staging` **before** updating/deleting the DB row; if storage deletion fails, the endpoint returns HTTP `500` and aborts without reporting success.
  - **CDN Cache Propagation Note**: Published `school-media` gallery objects use `Cache-Control: public, max-age=60, must-revalidate` (verified in live staging `madipuyzaikxbhvtsgsn`, where origin removal failed cache-busted/origin reads immediately while unbusted `cf-cache-status=HIT` served until TTL expiry).

## 4. Transport & Browser Headers (`next.config.ts`)
- Configures `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Strict-Transport-Security`, `Permissions-Policy`, and progressive `Content-Security-Policy-Report-Only`.

## 5. Known Transitive Dependency Advisory
- `next@15.5.29` bundles `postcss@8.4.31` inside its published tarball (`node_modules/next/node_modules/postcss`), which triggers `npm audit` for `postcss <=8.5.22`. Because Next.js only runs its internal PostCSS at build time on static project CSS, the vulnerable path is not reachable via untrusted user input.
- A separate `chore/nextjs-16-migration` branch (`3b05e25`) verified `next@16.5.1` (`postcss@8.5.23`, **0 `npm audit` vulnerabilities**), with 5 React-Compiler ESLint rules and `middleware.ts` → `proxy.ts` migration remaining before merging.
