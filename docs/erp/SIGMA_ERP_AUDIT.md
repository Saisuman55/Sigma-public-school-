# SIGMA_ERP_AUDIT.md — Technical & Functional Audit

**Project:** Sigma Public School (`Khordha, Odisha, India • Est. 1994 • Pre-Nursery to Class X`)  
**Audit Date:** 2026-12-10  
**Scope:** Existing Next.js/Supabase public website & CMS + Frappe v16 / ERPNext / Frappe Education / `frappe_docker` compatibility audit.  
**Status:** Read-only audit. Zero production website, Supabase, or DNS changes made.

---

## 1. Audit of Existing Sigma Public School Website (`Saisuman55/Sigma-public-school-`)

### 1.1 Architecture & Tech Stack (Observed in Repository)
- **Framework & Runtime:** Next.js `15.5.29` (App Router, Turbopack), React `19.1.0`, TypeScript (strict), Tailwind CSS 4, hosted on Vercel (`www.sigmaschoolkhordha.com` / `sigma-public-school.vercel.app`).
- **Database, Auth & Storage:** Supabase PostgreSQL (`ap-south-1`), Supabase Auth, Supabase Storage (`private-staging`, `school-media`, `public-disclosures`).
- **Security & Infra:** Upstash Redis (`@upstash/ratelimit`), Cloudflare Turnstile, `sharp` image sanitization/EXIF stripping, Nodemailer SMTP + Resend email outbox, Vitest + Playwright + `@axe-core/playwright`.
- **Security Headers (`next.config.ts`):** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security: max-age=31536000`, `Permissions-Policy`, and `Content-Security-Policy-Report-Only`.

### 1.2 Supabase Tables & Migrations (Observed in `supabase/migrations/20261208000000`–`20261209000007`)
| Table | Purpose | RLS & Security Posture |
| :--- | :--- | :--- |
| `admin_users` | CMS staff allowlist (`SUPER_ADMIN`, `SCHOOL_ADMIN`, `CONTENT_EDITOR`, `CMS_EDITOR`, `VIEWER`) | Linked via immutable `auth_user_id` UUID + `is_active`. |
| `school_settings` | Public school profile, timings, Principal message, optional external ERP links | Public `SELECT`; admin-only write. |
| `disclosure_info` | CBSE Revised Appendix-IX Sections A–E & documents | Public `SELECT`; admin-only write. |
| `notices_events` | Published school circulars, notices, and events | Anon reads `is_published = true`; admins manage drafts/publish. |
| `gallery_items` | Consent-gated campus gallery | Public reads ONLY `is_published = true AND consent_status = 'VERIFIED' AND approved_by IS NOT NULL`. |
| `admission_enquiries` | Public enquiry leads (`SPS-ENQ-YYYY-...`, `idempotency_key`, DPDP consent) | Anon has NO `SELECT`; inserted atomically via `service_role` RPC `create_admission_enquiry_with_outbox`. |
| `email_outbox` | Durable email queue (`ADMIN_NOTIFICATION`, `PARENT_CONFIRMATION`) | Claimed atomically via `FOR UPDATE SKIP LOCKED` (`claim_email_outbox_jobs`) by `service_role` only. |
| `admin_audit_logs` | Audit trail for admin mutations, media actions, and user changes | Read by `SUPER_ADMIN`/`SCHOOL_ADMIN`. |

### 1.3 Existing Enquiry, Email & CMS Workflows (Preserved Under Critical Addendum)
- **`POST /api/enquiries` (`src/app/api/enquiries/route.ts`):**
  1. Checks `isTrustedSameOriginRequest(request)` (`403` on cross-origin).
  2. Reads bounded JSON body (`readBoundedJsonBody`, `413` if oversized) and validates with `enquiryPayloadSchema` (`Pre-Nursery` to `Class X` only, Indian mobile, `dpdp_consent: true`).
  3. Checks honeypot (`website_url`), Upstash Redis rate limit (`429` / fail-closed `503`), and Cloudflare Turnstile (`verifyTurnstileToken`).
  4. Calls PostgreSQL RPC `create_admission_enquiry_with_outbox` to atomically insert `admission_enquiries` and `email_outbox` rows.
  5. Defers `processEmailOutboxBatch` in Next.js `after()` and falls back to `/api/cron/email-outbox` (`CRON_SECRET`).
- **CMS Admin (`/admin/*`):**
  - Dashboard (`/admin`), Admission Enquiries (`/admin/enquiries`), Notices & Consent Gallery (`/admin/notices`), Public Disclosure (`/admin/disclosure`), School Settings (`/admin/settings`), and Team/Outbox/Audit (`/admin/team`).
  - API routes: `/api/admin/enquiries`, `/api/admin/gallery`, `/api/admin/media`, `/api/admin/outbox`, `/api/admin/users`, `/api/cron/email-outbox`.
- **Conclusion:** The public website is hardened, compliant with CBSE Appendix-IX and DPDP Act 2023, and **must remain authoritative** for public marketing, disclosure, gallery, and initial enquiry capture + parent/admin enquiry emails.

---

## 2. Frappe Framework, ERPNext & Frappe Education Compatibility Audit

### 2.1 Verified Release Tags & Commit SHAs (Inspected via GitHub API on 2026-12-10)
| Repository | Pinned Release Tag | Published Date | Exact Commit / Tag SHA |
| :--- | :--- | :--- | :--- |
| `frappe/frappe` | `v16.65.0` | `2026-12-09T04:28:14Z` | `314dec450f578db4f4cd1987b152563648b32010` |
| `frappe/erpnext` | `v16.63.0` | `2026-12-09T13:11:24Z` | `316a03a7b660b672b40f23c75c920128a924669e` |
| `frappe/education` | `v16.1.0` | `2026-06-29T14:06:57Z` | `93bc7075753369457919720690f80c6d2207b5f2` |
| `frappe/frappe_docker` | `v4.4.0+f16` | `2026-12-03T15:51:04Z` | `305872d1881663307f6e811fad3377ea49214e19` |

> **Version Policy:** Production Docker images **MUST** pin these exact tags/SHAs in `apps.json` and build an immutable custom image containing `sigma_school` — never floating `version-16` or `develop` branches.

### 2.2 Runtime & Infrastructure Compatibility (Frappe v16 Stack)
- **Python:** 3.14 (supported by Frappe v16 images; `education` `pyproject.toml` specifies `requires-python >= 3.10`).
- **Node.js:** 24 (for Frappe v16 asset builds & `websocket` Socket.IO service).
- **Database:** MariaDB 11.8 (`utf8mb4_unicode_ci` collation).
- **Cache & Queue:** Split Redis (`redis-cache` and `redis-queue`).
- **Containers (`frappe_docker` `compose.yaml`):** `configurator`, `backend` (Gunicorn), `frontend` (Nginx), `websocket`, `queue-short`, `queue-long`, `scheduler`, `mariadb`, `redis-cache`, `redis-queue`, plus Traefik/reverse proxy for TLS.

### 2.3 Verified `frappe/education` `v16.1.0` Capabilities & Limitations
- **75 Native DocTypes Verified:** Includes `Student`, `Guardian`, `Student Applicant`, `Student Admission`, `Program`, `Program Enrollment`, `Course`, `Academic Year`, `Academic Term`, `Student Group`, `Instructor`, `Course Schedule`, `Room`, `Student Attendance`, `Student Attendance Tool`, `Student Leave Application`, `Assessment Plan`, `Assessment Result`, `Assessment Result Tool`, `Grading Scale`, `Fee Category`, `Fee Structure`, `Fee Schedule`, `Fees`, `Payment Record`, and `Student Report Generation Tool`.
- **Portal Route Verified (`hooks.py`):** `/edu-portal/<path:app_path>` (Frappe UI Student & Guardian portal introduced/updated in `v16.1.0`).
- **Key Limitations for Indian CBSE K–10 School (Pre-Nursery – Class X):**
  1. **Higher-Ed Terminology:** Uses `Program`, `Course`, `Instructor`, `Student Batch` by default; must be mapped/configured cleanly to `Class (Pre-Nursery – Class X)`, `Subject`, `Teacher`, `Section` without forcing college credit hours.
  2. **Report Cards & Certificates:** Built-in `Student Report Generation Tool` is generic; Sigma Public School needs branded (`#102B52` / `#D9A441` / `#FAF8F4`) printable Report Cards, Transfer Certificates (TC), and Fee Receipts matching school-approved layouts.
  3. **Indian Payment Gateways & UPI:** Must integrate Razorpay/UPI (or offline UPI-reference + receipt workflow) via verified Frappe Payments / `sigma_school` webhook rather than assuming out-of-the-box support.
  4. **Multi-Child Guardian Isolation:** Must be explicitly verified and hardened with DocType User Permissions / custom permission query conditions so Guardian A can never query Guardian B's child records via `/api/resource/*` or `/edu-portal`.
  5. **HRMS & Payroll:** `frappe/hrms` is a separate app; basic staff profiles, class-teacher assignments, and attendance can use `Instructor` / `Employee` without full payroll unless the school confirms payroll is required.
