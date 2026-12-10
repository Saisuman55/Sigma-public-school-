# SIGMA_ERP_TEST_PLAN.md — Executable QA, Continuity & Isolation Test Plan

**Environment:** Local Docker (`erp.localhost`) / Staging VPS (`staging-erp.sigmaschoolkhordha.com`)  
**Data Policy:** Synthetic anonymized test records only.  
**Status Legend:** `PASS` | `FAIL` | `BLOCKED` | `NOT TESTED`

---

## 1. STEP 4–6 Local Verification Results (2026-12-10)

| ID | Check | Status | Observed Evidence |
| :--- | :--- | :--- | :--- |
| **INF-01** | `sigma-erp` repo & `sigma_school` Python/JSON/Bash validation | **PASS** | `py_compile`, `JSON.parse`, `bash -n`, and `git init` (`1bbc0bb`) succeeded with 0 errors. |
| **INF-02** | Docker image build (`Containerfile`) & Compose startup | **BLOCKED** | Docker Engine / Docker Desktop is not installed on the local macOS host (`docker: command not found`). |
| **INF-03** | Frappe site creation, ERPNext + Education + `sigma_school` install | **BLOCKED** | Blocked on `INF-02` (requires Docker daemon). |
| **INF-04** | Database migrations, Redis ping, worker & scheduler execution | **BLOCKED** | Blocked on `INF-02` (commands ready in `scripts/verify-stack.sh`). |
| **INF-05** | `bench backup --with-files` & restore persistence check | **BLOCKED** | Blocked on `INF-02` (commands ready in `scripts/backup-restore-test.sh`). |

---

## 2. Executable Functional & Isolation Test Cases (Run Once Docker / Staging Is Up)

### A. Critical Continuity & Enquiry Integration (Mandatory Regression Suite)
| Case | Test Steps & Expected Result |
| :--- | :--- |
| **CONT-01** | Submit valid synthetic enquiry on Next.js `/admissions` → HTTP `201`, row saved in Supabase `admission_enquiries`, 2 jobs in `email_outbox`, parent & admin emails delivered. |
| **CONT-02** | Trigger async sync worker → `sigma_school.api.enquiries.upsert_enquiry` returns `created`; `Sigma Enquiry Sync` row exists; **0** duplicate emails sent by Frappe. |
| **CONT-03** | Re-run sync with same `supabase_enquiry_id` → returns `duplicate_skipped`; no second `Sigma Enquiry Sync` row created. |
| **CONT-04** | Stop Frappe `backend` container (`docker compose stop backend`), submit new enquiry on Next.js `/admissions` → Next.js still returns `201`, Supabase saves enquiry, `email_outbox` sends parent/admin emails normally; sync job retries with backoff. |
| **CONT-05** | Start Frappe `backend` (`docker compose start backend`), re-run sync → previously queued enquiry syncs cleanly (`created`). |

### B. Security & Cross-Tenant Isolation (`bench run-tests` + API Checks)
| Case | Test Steps & Expected Result |
| :--- | :--- |
| **SEC-01** | **Cross-Parent Isolation:** Guardian A calls `GET /api/resource/Student/<Child_B>` and `GET /api/resource/Fees/<Child_B_Fee>` → HTTP `403`. |
| **SEC-02** | **Multi-Child Guardian:** Guardian A linked to Child A1 (Class II) & Child A2 (Class VI) sees both children in `/edu-portal`, and zero other students. |
| **SEC-03** | **Teacher Isolation:** Teacher 1 (assigned to Class V-A) marks attendance for Class V-A (`200`), attempts to view `Fees` (`1=0` / empty) or Class IX student (`403`), and attempts to read `sigma_medical_notes` (`permlevel=1` hidden). |
| **SEC-04** | **Timetable Double-Booking:** Create two overlapping `Course Schedule` records for the same `Instructor` on the same date → `validate_no_teacher_overlap` throws `ValidationError`. |

### C. Core School Workflows (Synthetic Data)
| Case | Test Steps & Expected Result |
| :--- | :--- |
| **FUNC-01** | **Student Lifecycle:** Create `Student` (Pre-Nursery – Class X), link `Guardian`, enroll in `Program`, promote to next class. |
| **FUNC-02** | **Fees & Reconciliation:** Generate `Fees` invoice from `Fee Structure`, record partial `Payment Entry`, apply concession, verify ERPNext General Ledger balance matches `Fees.outstanding_amount`. |
| **FUNC-03** | **Attendance & Exams:** Bulk mark `Student Attendance`, enter `Assessment Result` marks, verify teacher-to-principal approval workflow. |
| **OPER-01** | **Operational Resilience:** Run `docker compose restart`, verify `db-data` & `sites` persist; run `scripts/backup-restore-test.sh` and verify full restore on clean DB. |
