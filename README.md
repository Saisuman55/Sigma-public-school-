<p align="center">
  <img src="public/school-assets/logo.jpg" alt="Sigma Public School Crest" width="240" />
</p>

<h1 align="center">Sigma Public School — Official Website &amp; Admin CMS</h1>

<p align="center">
  <strong>Khordha, Odisha, India • Est. 1994 • Pre-Nursery to Class X</strong><br />
  Managed by <strong>Sigma Group of Association, Khordha</strong> • CBSE / NCERT Curriculum • State NOC Approved (COR No. 13266)
</p>

<p align="center">
  <a href="https://sigma-public-school.vercel.app/">
    <img src="https://img.shields.io/badge/Live%20Website-sigma--public--school.vercel.app-102B52?style=for-the-badge&logo=vercel&logoColor=D9A441" alt="Live Website" />
  </a>
  <img src="https://img.shields.io/badge/CBSE%20%2F%20NCERT-Pre--Nursery%20to%20Class%20X-D9A441?style=for-the-badge" alt="CBSE NCERT Pre-Nursery to Class X" />
  <img src="https://img.shields.io/badge/DPDP%20Act%202023-Consent%20Compliant-1D4F91?style=for-the-badge" alt="DPDP Act 2023 Compliant" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15.5.29-000000?style=flat-square&logo=next.js" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20RLS%20%2B%20MFA-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Upstash-Redis%20Rate%20Limit-00E9A3?style=flat-square&logo=redis&logoColor=black" alt="Upstash Redis" />
  <img src="https://img.shields.io/badge/Playwright%20%2B%20axe--core-WCAG%202.2%20AA-2EAD33?style=flat-square&logo=playwright&logoColor=white" alt="Playwright and axe-core" />
</p>

---

> [!NOTE]
> **Academic Scope & Governance:** Sigma Public School is an English-medium co-educational institution following the CBSE / NCERT curriculum strictly from **Pre-Nursery to Class X** (Foundational, Preparatory, Middle, and Secondary stages), compliant with the RTE & RCFCE Acts and CBSE Revised Appendix-IX Mandatory Public Disclosure.

---

## Key Highlights

| Pillar | What's Built |
| :--- | :--- |
| **Admissions & Enquiry** | Zod-validated enquiry flow (`POST /api/enquiries`), **DPDP Act 2023** consent logging, same-origin + honeypot checks, **Upstash Redis** rate limiting, **Cloudflare Turnstile**, and atomic PostgreSQL + email outbox persistence. |
| **CBSE Disclosure** | Print-friendly **Revised Appendix-IX** (`/mandatory-public-disclosure`) covering Sections A–E, TGT/PRT/NTT staff breakdown, Class X 3-year results, and official documents. |
| **Consent-Gated Gallery** | Two-stage pipeline: uploads enter `private-staging` (EXIF-stripped via `sharp`), require **verified parental consent + senior admin approval** to publish to `school-media`, and immediately unpublish on withdrawal. |
| **Zero-Trust Admin CMS** | Immutable `auth_user_id` identity, role allowlists (`SUPER_ADMIN`, `SCHOOL_ADMIN`, `CONTENT_EDITOR`, `CMS_EDITOR`, `VIEWER`), enforced **TOTP MFA (`aal2`)**, and audit logging. |
| **Accessible & Bilingual** | English / Odia (`ଓଡ଼ିଆ`) admissions summary, searchable parent FAQ, responsive across `320px`–`1920px`, and verified with **WCAG 2.2 AA** (`@axe-core/playwright`). |

---

## System Architecture

```mermaid
flowchart LR
  Parent["Parent / Visitor"] -->|"HTTPS + Turnstile"| NextAPI["POST /api/enquiries"]
  NextAPI -->|"Rate Limit"| Redis["Upstash Redis"]
  NextAPI -->|"Atomic RPC"| DB[("Supabase PostgreSQL\nEnquiry + Outbox")]
  Cron["Cron /api/cron/email-outbox"] -->|"SKIP LOCKED Claim"| DB
  Cron -->|"SMTP / Resend"| Mail["Admin & Parent Emails"]

  Admin["Admin (AAL2 TOTP MFA)"] -->|"Upload Image"| Staging["private-staging Bucket"]
  Admin -->|"Verify Parental Consent"| Gallery["school-media + gallery_items"]
```

---

## Brand & Design Tokens

| Token | Hex | Usage |
| :--- | :--- | :--- |
| **Royal Navy** | `#102B52` | Primary brand, header, hero, footer |
| **Professional Blue** | `#1D4F91` | Secondary actions & interactive accents |
| **Warm Gold** | `#D9A441` | Primary CTAs, crest borders, active highlights |
| **Warm Ivory / Paper** | `#EFECE4` / `#FAF8F4` | Low-glare academic canvas & elevated cards |

---

## Application Routes

<details>
<summary><strong>Public Website Routes (12 Pages)</strong></summary>

| Route | Description |
| :--- | :--- |
| `/` | Homepage (Hero, Latest Notice strip, Academic Stages, Campus Highlights) |
| `/about` | School history, vision, mission, and 3D school crest |
| `/academics` | Foundational, Preparatory, Middle, and Secondary (Pre-Nursery – Class X) curriculum |
| `/facilities` | Classrooms, science & computer labs, library, safety, and transport |
| `/activities` | Co-curricular, sports, and student life |
| `/gallery` | Consent-verified campus photo gallery with category filters & lightbox |
| `/news` | Published notices, circulars, and events with search & filters |
| `/admissions` | Bilingual admissions guide, searchable FAQ, and Admission Enquiry form |
| `/contact` | School office hours, helpdesk, and campus location |
| `/mandatory-public-disclosure` | CBSE Revised Appendix-IX Mandatory Public Disclosure |
| `/privacy-policy` | DPDP Act, 2023 privacy notice |
| `/terms` | Website terms and conditions |

</details>

<details>
<summary><strong>Admin CMS & API Endpoints</strong></summary>

| Route | Description |
| :--- | :--- |
| `/admin/login`, `/admin/mfa` | Administrator sign-in and TOTP MFA enrollment/verification (`aal2`) |
| `/admin`, `/admin/enquiries` | Dashboard & admission enquiry management with CSV export |
| `/admin/notices` | Notices/events and consent-gated gallery management |
| `/admin/disclosure`, `/admin/settings` | Appendix-IX disclosure and school settings management |
| `POST /api/enquiries` | Public admission enquiry submission |
| `GET /api/cron/email-outbox` | Authenticated (`CRON_SECRET`) email outbox batch processor |
| `/api/admin/enquiries`, `/api/admin/gallery`, `/api/admin/media` | AAL2-protected admin APIs |

</details>

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (.env.local from .env.example)
#    Supabase, Upstash Redis, Cloudflare Turnstile, SMTP/Resend, CRON_SECRET

# 3. Start local development server (Turbopack)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Scripts & Verification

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

## Documentation

Database schemas and incremental security/consent migrations live under `supabase/migrations/`. Engineering, security, and QA reports are maintained in `docs/`:

- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md)
- [Security Implementation](docs/SECURITY_IMPLEMENTATION.md)
- [Supabase Security](docs/SUPABASE_SECURITY.md)
- [Privacy & Data Protection](docs/PRIVACY_AND_DATA_PROTECTION.md)
- [Testing Report](docs/TESTING_REPORT.md)
- [Button & Feature Audit](docs/BUTTON_AND_FEATURE_AUDIT.md)
- [Repository Audit](docs/REPOSITORY_AUDIT.md)
