# SIGMA_ERP_ARCHITECTURE.md — System Architecture, Data Flows & RBAC

**Institution:** Sigma Public School, Khordha, Odisha (Pre-Nursery to Class X)  
**Proposed ERP Hostname:** `erp.sigmaschoolkhordha.com` (separate Linux VPS, Docker Compose)  
**Public Website Hostname:** `www.sigmaschoolkhordha.com` (Vercel + Supabase, unchanged)

---

## 1. High-Level System Architecture

```mermaid
flowchart TB
  subgraph PublicWeb["Public Website (Vercel + Supabase — Authoritative for Marketing & Initial Enquiries)"]
    ParentBrowser["Parent / Visitor Browser"] -->|"HTTPS + Turnstile"| NextApp["Next.js 15 App Router\n(www.sigmaschoolkhordha.com)"]
    NextApp -->|"Rate Limit"| Upstash["Upstash Redis"]
    NextApp -->|"Atomic RPC"| SupaDB[("Supabase PostgreSQL\nadmission_enquiries + email_outbox")]
    CronOutbox["/api/cron/email-outbox"] -->|"Authoritative Parent & Admin Emails"| SupaSMTP["Nodemailer SMTP / Resend"]
    SyncWorker["Async ERP Sync Worker\n(Server-to-Server, Idempotent)"] -->|"Reads unsynced enquiries"| SupaDB
  end

  subgraph VPS["Self-Hosted Linux VPS (India / Mumbai Region — Docker Compose)"]
    Traefik["Traefik / Nginx Reverse Proxy\n(TLS 1.3 HTTPS Only)"]
    SyncWorker -->|"HTTPS Token Auth\nX-Idempotency-Key: enquiry.id"| Traefik
    StaffParent["Principal / Teachers / Accounts / Parents\n(erp.sigmaschoolkhordha.com)"] -->|"HTTPS + MFA"| Traefik

    Traefik --> Frontend["frontend (Nginx)"]
    Traefik --> WebSocket["websocket (Node 24)"]
    Frontend --> Backend["backend (Frappe v16.65 + ERPNext v16.63\n+ Education v16.1.0 + sigma_school)"]
    Backend --> MariaDB[("MariaDB 11.8\nInternal Network Only")]
    Backend --> RedisCache["redis-cache"]
    Backend --> RedisQueue["redis-queue"]
    Workers["queue-short / queue-long / scheduler"] --> MariaDB
    Workers --> RedisQueue
    Workers --> ERPSMTP["ERP Internal Email\n(Fees, Attendance, Exams)"]
    Workers -->|"Encrypted Off-site Backups"| BackupObj["S3 / Backblaze B2"]
  end
```

---

## 2. Enquiry-to-Frappe Continuity Data Flow (Critical Addendum)

1. Parent submits enquiry on `www.sigmaschoolkhordha.com/admissions`.
2. Next.js validates Turnstile, Upstash Redis rate limit, Zod schema, and DPDP consent.
3. PostgreSQL RPC `create_admission_enquiry_with_outbox` atomically persists `admission_enquiries` + `email_outbox` in Supabase.
4. Next.js `email_outbox` delivers the **parent confirmation email** and **school admin notification email** independently of Frappe.
5. An independent async sync job (`erp_sync_outbox` / cron worker) calls `POST https://erp.sigmaschoolkhordha.com/api/method/sigma_school.api.enquiries.upsert_enquiry` with `Authorization: token <key>:<secret>` and `supabase_enquiry_id`.
6. Frappe creates/updates a `Student Applicant` / `Sigma Enquiry` record idempotently **without** sending duplicate confirmation emails.
7. If Frappe is temporarily down, Supabase marks the sync job `FAILED` with exponential backoff (`DEAD_LETTER` after max retries); the public website and email notifications remain 100% unaffected.

---

## 3. Authoritative Source-of-Truth Matrix

| Data Domain | Authoritative System | Notes |
| :--- | :--- | :--- |
| Public School Pages, CBSE Appendix-IX, Consent Gallery, Notices | **Next.js + Supabase** | Publicly cached, DPDP consent-gated. |
| Initial Web Admission Enquiry & Confirmation Emails | **Next.js + Supabase (`email_outbox`)** | Async one-way push to Frappe; no duplicate emails. |
| Enrolled Students, Guardians, Admissions Register, Promotions | **Frappe Education (`sigma_school`)** | Never mirrored to public Supabase. |
| Fee Structures, Invoices, Receipts, Ledgers, Concessions | **ERPNext + Frappe Education** | Full accounting reconciliation in ERPNext. |
| Attendance, Timetables, Exams, Marks, Report Cards | **Frappe Education (`sigma_school`)** | Class/teacher scoped access. |
| Parent/Guardian & Teacher Portals | **Frappe (`/edu-portal` + `sigma_school`)** | Linked from website via external portal link. |

---

## 4. Role-Permission Matrix

| Role | Student & Guardian | Admissions | Fees & Receipts | Attendance | Exams & Report Cards | Timetable | System & Audit |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Super Admin** | Full | Full | Full | Full | Full | Full | Full + MFA |
| **Principal** | Read All + Promote | Approve / Reject | Read Summary | Read All + Approve | Approve Results | Read All | Read Audit |
| **Admission Staff** | Create / Edit Draft | Full Workflow | Admission Fee View | None | None | None | Own Logs |
| **Accounts Staff** | Read Basic | Read Approved | Full (Invoices, Receipts, Refunds) | None | None | None | Financial Audit |
| **Class / Subject Teacher** | Read Assigned Classes Only (No Medical/Fees) | None | None | Mark & View Assigned Classes Only | Enter Marks (Assigned Subjects) | View Own & Class | None |
| **Guardian / Parent** | Own Linked Children Only | View Own Application | View Own Ledger & Pay | View Own Children | View Published Report Cards | View Child Class | None |
| **Student** | Own Profile (Policy-Gated) | None | None | View Own | View Published | View Own | None |
