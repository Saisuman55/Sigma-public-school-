# SIGMA_ERP_SECURITY_PLAN.md — Security, Privacy & Access Isolation

**Target:** `erp.sigmaschoolkhordha.com` (Frappe v16 + `sigma_school` on self-hosted Linux VPS)  
**Compliance Context:** Indian Digital Personal Data Protection (DPDP) Act, 2023 & child-data confidentiality *(legal/policy sign-off by school management required before live rollout)*.

---

## 1. Application-Layer Access Control & Isolation

- **Guardian-to-Child Isolation (`sigma_school/permissions.py`):**
  - `student_permission_query`, `student_attendance_permission_query`, and `fees_permission_query` + `has_student_permission` / `has_fees_permission` strictly restrict `Guardian` users to `Student` records linked via `Student Guardian` where `Guardian.email_address == frappe.session.user`.
  - Multi-child guardians see **only** their linked children; direct `/api/resource/Student/<other_id>` or `/api/resource/Fees/<other_id>` returns `403 PermissionError`.
- **Teacher Class-Scope Isolation (`sigma_school/permissions.py`):**
  - `Sigma Teacher` / `Instructor` users can view/mark attendance and enter marks **only** for `Student Group`s where they are listed in `Student Group Instructor`.
  - `fees_permission_query` returns `1=0` for Teachers (zero access to `Fees` or accounting ledgers).
  - `Student.sigma_medical_notes` is set to `permlevel = 1`, readable only by `Sigma Principal` and `System Manager`.
- **Financial Record Restrictions:**
  - Only `Sigma Accounts Officer` and `System Manager` can create/cancel `Fees`, `Payment Entry`, or refunds; `Sigma Principal` has read-only summary access.
- **Document Security:**
  - All student/staff/admission uploads use `is_private = 1` (`/private/files/...`), served only through authenticated Frappe session/permission checks (no predictable public URLs).

---

## 2. Authentication, MFA, Rate Limiting & Audit Trails

- **Privileged MFA:** Enable Frappe Two-Factor Authentication (TOTP App) for `System Manager`, `Sigma Principal`, `Sigma Accounts Officer`, and `Sigma Admission Officer`.
- **Password & Session Policy:** Minimum 12-character passwords, password-history enforcement, session expiry (`6–8 hours`), and brute-force login lockout via Frappe `Security Settings`.
- **Server-to-Server API Security (`upsert_enquiry`):**
  - Dedicated low-privilege integration user (`Sigma Admission Officer` role only), `Authorization: token <api_key>:<api_secret>` stored solely in Next.js/worker server environment (never in browser JS).
  - Rate-limited at Traefik/Nginx reverse proxy + idempotent on `supabase_enquiry_id`.
- **Audit Logging:**
  - Enable `track_changes = 1` on `Student`, `Guardian`, `Fees`, `Payment Entry`, `Student Attendance`, `Assessment Result`, and `Sigma Enquiry Sync`.
  - Monitor Frappe `Activity Log`, `Access Log`, and Nginx/Traefik access logs.

---

## 3. VPS Infrastructure Security Controls

- SSH key-only authentication (`PasswordAuthentication no`, root login disabled).
- `ufw` firewall allowing **only** `22/tcp` (restricted SSH), `80/tcp` (ACME/redirect), and `443/tcp` (HTTPS TLS 1.3).
- `mariadb` (`3306`) and `redis` (`6379`) bound exclusively to the internal Docker bridge network (`sigma-internal`); zero public ports.
- Automated `unattended-upgrades` for OS security patches, pinned container image digests, and encrypted off-site backups (`age` / `restic` / `rclone` to S3/Backblaze B2).
