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

<p align="center">
  <a href="#academic-pathway">Academic Pathway</a> •
  <a href="#why-this-platform-stands-out">Key Highlights</a> •
  <a href="#system-architecture">Architecture</a> •
  <a href="#brand-palette">Brand Palette</a> •
  <a href="#project-structure">Project Structure</a> •
  <a href="#application-routes">Routes</a> •
  <a href="#documentation">Docs</a>
</p>

---

> [!IMPORTANT]
> **Built for Real Indian K–10 School Operations:** Strictly scoped to **Pre-Nursery through Class X** under the CBSE / NCERT framework (RTE & RCFCE Act compliant), combining a low-glare editorial parent experience, **English + ଓଡ଼ିଆ (Odia)** bilingual admissions guidance, and a zero-trust **AAL2 TOTP MFA** administration CMS.

---

## Academic Pathway

```mermaid
flowchart LR
  A["🌱 Foundational Stage\nPre-Nursery – UKG\nPlay-way & TLM"] --> B["📘 Preparatory Stage\nClasses I – V\nNCERT + Computer Ed"]
  B --> C["🔬 Middle Stage\nClasses VI – VIII\nLabs, Spoken English & Yoga"]
  C --> D["🎓 Secondary Stage\nClasses IX – X\nCBSE Board Readiness"]
```

---

## Why This Platform Stands Out

| Pillar | What's Engineered |
| :--- | :--- |
| **Online Admission Application** | Dedicated `/admissions/apply` workflow with **Email OTP parent verification**, `HttpOnly` session cookies, Sections A–E, **Private Section D document uploads** (`private-admissions` bucket with magic-byte validation), and legacy verified-form recovery leading to physical original verification at the School Office. |
| **Admissions Enquiry & Fee Structure** | Separate `/admissions` quick enquiry flow (`POST /api/enquiries`), **Academic Year 2027–28 Fee Structure** (`NURSERY`–`Class IX`), **DPDP Act 2023** verifiable parental consent, `sessionStorage` draft persistence, **Upstash Redis** rate limiting, **Cloudflare Turnstile**, and atomic PostgreSQL + `email_outbox` persistence. |
| **Bilingual & Parent UX** | English / **ଓଡ଼ିଆ (Odia)** admissions guide, interactive **DOB → Class Eligibility Checker**, searchable parent FAQ, notice deep-linking (`#notice-<id>`) with **Urgent Only** filter & WhatsApp share, responsive across `360px`–`1920px`, and **WCAG 2.2 AA** (`@axe-core/playwright`). |
| **Consent-Gated Photo Pipeline** | Uploads land in `private-staging` (EXIF-stripped via `sharp`), require **verified parental consent + senior admin approval** to publish to `school-media`, tombstone immediately on withdrawal, and render with smooth lightbox crossfades. |
| **Admission Management Admin Portal** | Zero-trust **AAL2 TOTP MFA** CMS: `/admin/admissions/*` (application review, incomplete/legacy form follow-up, short-lived signed document downloads, physical verification & independent admission decision tracking). |
| **CBSE Appendix-IX Ready** | Dedicated `/mandatory-public-disclosure` page (CBSE Circular 01/2026 Revised Appendix-IX + 2027–28 Fee Structure) with `@media print` support covering Sections A–E, staff breakdown, and official documents. |

---

## System Architecture

```mermaid
flowchart LR
  Parent["Parent / Visitor"] -->|"HTTPS + Turnstile"| EnquiryAPI["POST /api/enquiries"]
  EnquiryAPI -->|"Rate Limit"| Redis["Upstash Redis"]
  EnquiryAPI -->|"Atomic RPC"| DB[("Supabase PostgreSQL\nEnquiries, Forms & Outbox")]

  Parent -->|"Email OTP Session"| FormApp["Online Admission Form\n+ private-admissions Storage"]

  Cron["Cron /api/cron/email-outbox"] -->|"SKIP LOCKED Claim"| DB
  Cron -->|"SMTP / Resend"| Mail["Parent & Admin Emails"]

  Admin["Admin (AAL2 TOTP MFA)"] -->|"Review & Verify"| CMS["Admissions, Verification\n& Consent-Gated Gallery"]
```

---

## Brand Palette

<p>
  <img src="https://img.shields.io/badge/Royal%20Navy-%23102B52-102B52?style=for-the-badge" alt="Royal Navy #102B52" />
  <img src="https://img.shields.io/badge/Professional%20Blue-%231D4F91-1D4F91?style=for-the-badge" alt="Professional Blue #1D4F91" />
  <img src="https://img.shields.io/badge/Warm%20Gold-%23D9A441-D9A441?style=for-the-badge" alt="Warm Gold #D9A441" />
  <img src="https://img.shields.io/badge/Warm%20Ivory-%23EFECE4-EFECE4?style=for-the-badge" alt="Warm Ivory #EFECE4" />
  <img src="https://img.shields.io/badge/Warm%20Paper-%23FAF8F4-FAF8F4?style=for-the-badge" alt="Warm Paper #FAF8F4" />
</p>

> Low-glare warm academic surfaces paired with high-contrast Royal Navy typography and Warm Gold accents for comfortable reading on mobile and desktop.

---

## Project Structure

```text
├── src/
│   ├── app/                  # Public pages, /admissions/apply & payment flow, /admin/* CMS & API routes
│   ├── components/           # Reusable UI, Admission/Enquiry forms, UPI QR screen, Fee table & CMS modules
│   ├── lib/                  # Auth guards, Turnstile, Redis rate-limit, outbox, UPI/entitlement & media security
│   └── __tests__/            # Vitest unit & security test suite (17 files, 86 tests)
├── supabase/migrations/      # PostgreSQL schema, RLS policies, atomic RPCs & storage rules
├── e2e/                      # Playwright E2E, responsive & axe-core specs
├── public/school-assets/     # Official school crest & verified assets
└── docs/                     # Audit, security, deployment, privacy & testing reports
```

---

## Application Routes

<details>
<summary><strong>Public Website Routes</strong></summary>

| Route | Description |
| :--- | :--- |
| `/` | Homepage (Hero, Latest Notice strip, Academic Stages, Campus Highlights) |
| `/about` | School history, vision, mission, and 3D school crest |
| `/academics` | Foundational, Preparatory, Middle, and Secondary (Pre-Nursery – Class X) curriculum |
| `/facilities` | Classrooms, science & computer labs, library, safety, and transport |
| `/activities` | Co-curricular, sports, and student life |
| `/gallery` | Consent-verified campus photo gallery with category filters & lightbox |
| `/news` | Published notices, circulars, and events with search & filters |
| `/admissions` | Bilingual admissions guide, 2027–28 Fee Structure, searchable FAQ, and Admission Enquiry form |
| `/admissions/apply` | Email OTP verified Online Admission Application (Sections A–E & private document uploads) |
| `/rte-admissions` | RTE Act, 2009 Section 12(1)(c) & official Odisha RTE Paradarshi portal information |
| `/contact` | School office hours, helpdesk, and campus location |
| `/mandatory-public-disclosure` | CBSE Circular 01/2026 Revised Appendix-IX & 2027–28 Fee Structure |
| `/privacy-policy` | DPDP Act, 2023 privacy notice |
| `/terms` | Website terms and conditions |

</details>

<details>
<summary><strong>Admin CMS &amp; API Endpoints (AAL2 TOTP MFA)</strong></summary>

| Route | Description |
| :--- | :--- |
| `/admin/login`, `/admin/mfa` | Administrator sign-in and TOTP MFA enrollment/verification (`aal2`) |
| `/admin`, `/admin/enquiries` | Command-center KPI dashboard & admission enquiry search, notes, delete & CSV export |
| `/admin/admissions` | Admission applications dashboard (`purchased`, `submitted`, `documents`, `verification`, `clarification`, `decisions`, `[id]` review) |
| `/admin/notices` | Create/edit/publish notices & consent-gated gallery approval/withdrawal |
| `/admin/disclosure`, `/admin/settings` | Appendix-IX disclosure, school settings, media previews & instant cache revalidation |
| `/admin/team` | Admin user & role management, email outbox monitor/retry & security audit logs |
| `POST /api/enquiries` | Public admission enquiry submission |
| `/api/admissions/*` | Email OTP session, draft save, document upload & final application submission |
| `GET /api/cron/email-outbox` | Authenticated (`CRON_SECRET`) email outbox batch processor |
| `/api/admin/*` | Authenticated (`requireAdminApi` + `aal2`) admin APIs for enquiries, admissions, gallery, media, users, outbox & revalidation |

</details>

---

## Local Development & Verification

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (.env.local from .env.example)
#    Supabase, Upstash Redis, Cloudflare Turnstile, SMTP/Resend, CRON_SECRET

# 3. Start local development server (Turbopack)
npm run dev
```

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

Engineering, security, and QA reports are maintained in `docs/`:

- [Admission Compliance Report](docs/ADMISSION_COMPLIANCE_REPORT.md)
- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md)
- [Security Implementation](docs/SECURITY_IMPLEMENTATION.md)
- [Supabase Security](docs/SUPABASE_SECURITY.md)
- [Privacy & Data Protection](docs/PRIVACY_AND_DATA_PROTECTION.md)
- [Testing Report](docs/TESTING_REPORT.md)
- [Button & Feature Audit](docs/BUTTON_AND_FEATURE_AUDIT.md)
- [Repository Audit](docs/REPOSITORY_AUDIT.md)
