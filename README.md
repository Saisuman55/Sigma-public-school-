<p align="center">
  <img src="public/school-assets/logo-3d.svg" alt="Sigma Public School 3D Circular Crest" width="160" />
</p>

<h1 align="center">Sigma Public School — Official Website &amp; Admin CMS</h1>

<p align="center">
  <strong>Khordha, Odisha, India • Est. 1994</strong><br />
  Managed by <strong>Sigma Group of Association, Khordha</strong> • English-medium co-educational institution following the <strong>CBSE / NCERT curriculum from Pre-Nursery to Class X</strong> (State NOC Approved / COR No. 13266, RTE &amp; RCFCE Act compliant).
</p>

---

## Key Features

- **Public School Website (Pre-Nursery to Class X):**
  - Editorial homepage with live latest-notice strip, academic stages prospectus, campus facilities, co-curricular activities, and bilingual (English / Odia) admissions summary.
  - **Admissions Enquiry (`POST /api/enquiries`):** Zod-validated enquiry form with DPDP Act, 2023 consent capture, honeypot, same-origin enforcement, Upstash Redis distributed rate limiting, Cloudflare Turnstile bot protection, and atomic PostgreSQL enquiry + email outbox persistence.
  - **CBSE Mandatory Public Disclosure (`/mandatory-public-disclosure`):** Print-friendly Revised Appendix-IX disclosure (Sections A–E, staff breakdown, Class X 3-year results, and official document links).
  - **Notices, Events & Consent-Gated Gallery:** Live notices/events filtering & keyword search, plus a consent-verified campus photo gallery with lightbox navigation.
- **Administration CMS (`/admin/*`):**
  - Role-based access control (`SUPER_ADMIN`, `SCHOOL_ADMIN`, `CONTENT_EDITOR`, `CMS_EDITOR`, `VIEWER`) backed by Supabase Auth, immutable `auth_user_id` linking, and enforced **TOTP MFA (`aal2`)**.
  - **Enquiries Management (`/admin/enquiries`):** Status tracking, follow-up notes, and CSV export.
  - **Notices & Consent-Gated Gallery (`/admin/notices`):** Draft/publish/delete notices and a two-step private-staging (`private-staging`) → parental-consent approval (`school-media`) → consent-withdrawal gallery workflow.
  - **School Settings & Disclosure (`/admin/settings`, `/admin/disclosure`):** Manage school contact details, timings, history, and Appendix-IX disclosure records.
- **Reliable Email Outbox (`/api/cron/email-outbox`):**
  - `FOR UPDATE SKIP LOCKED` atomic job claiming, lease expiration recovery, exponential retry backoff, dead-letter handling, and Nodemailer SMTP / Resend delivery for school notifications and parent confirmations.

---

## Tech Stack

- **Framework:** Next.js 15 (`15.5.29`, App Router, Turbopack), React 19, TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS 4, Lucide React, Plus Jakarta Sans & Inter (`@fontsource`)
- **Database, Auth & Storage:** Supabase PostgreSQL (RLS), Supabase Auth (`aal2` TOTP MFA), Supabase Storage (`private-staging`, `school-media`, `public-disclosures`)
- **Security & Infra:** Upstash Redis (`@upstash/ratelimit`), Cloudflare Turnstile, Sharp (image sanitization & EXIF stripping), Nodemailer / Resend
- **Testing:** Vitest, Testing Library, Playwright, `@axe-core/playwright`

---

## Application Routes

### Public Routes
| Route | Description |
| :--- | :--- |
| `/` | Homepage (Hero, Latest Notice strip, Academic Stages, Campus Highlights) |
| `/about` | School history, vision, mission, and leadership |
| `/academics` | Foundational, Preparatory, Middle, and Secondary (Pre-Nursery – Class X) curriculum |
| `/facilities` | Campus classrooms, labs, library, safety, and transport |
| `/activities` | Co-curricular, sports, and student life |
| `/gallery` | Consent-verified campus photo gallery with category filters & lightbox |
| `/news` | Published notices, circulars, and events with search & filters |
| `/admissions` | Bilingual admissions guide, searchable FAQ, and Admission Enquiry form |
| `/contact` | School office hours, helpdesk, and campus location |
| `/mandatory-public-disclosure` | CBSE Revised Appendix-IX Mandatory Public Disclosure |
| `/privacy-policy` | DPDP Act, 2023 privacy notice |
| `/terms` | Website terms and conditions |

### Admin & API Routes
| Route | Description |
| :--- | :--- |
| `/admin/login`, `/admin/mfa` | Administrator sign-in and TOTP MFA enrollment/verification (`aal2`) |
| `/admin`, `/admin/enquiries` | Dashboard & admission enquiry management |
| `/admin/notices` | Notices/events and consent-gated gallery management |
| `/admin/disclosure`, `/admin/settings` | Appendix-IX disclosure and school settings management |
| `POST /api/enquiries` | Public admission enquiry submission |
| `GET /api/cron/email-outbox` | Authenticated (`CRON_SECRET`) email outbox batch processor |
| `/api/admin/enquiries`, `/api/admin/gallery`, `/api/admin/media` | AAL2-protected admin APIs |

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your values (never commit `.env.local`):
- **Supabase:** `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- **Rate Limiting:** `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
- **Bot Protection:** `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `REQUIRE_TURNSTILE`
- **Email & Cron:** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` (or `SMTP_PASS`), `SMTP_FROM`, `SCHOOL_ENQUIRY_EMAIL`, `RESEND_API_KEY`, `CRON_SECRET`

### 3. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js development server with Turbopack |
| `npm run build` | Build optimized production bundle (`next build --turbopack`) |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm test` | Run Vitest unit & security test suite (`src/__tests__/`) |
| `npx playwright test` | Run Playwright E2E, responsive, and `axe-core` accessibility suite (`e2e/`) |

---

## Database & Documentation

Database schemas and incremental security/consent migrations live under `supabase/migrations/`. Detailed engineering, security, and verification documentation is maintained in `docs/`:

- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md)
- [Security Implementation](docs/SECURITY_IMPLEMENTATION.md)
- [Supabase Security](docs/SUPABASE_SECURITY.md)
- [Privacy & Data Protection](docs/PRIVACY_AND_DATA_PROTECTION.md)
- [Testing Report](docs/TESTING_REPORT.md)
- [Button & Feature Audit](docs/BUTTON_AND_FEATURE_AUDIT.md)
- [Repository Audit](docs/REPOSITORY_AUDIT.md)
