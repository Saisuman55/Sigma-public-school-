# SIGMA_ERP_TEST_PLAN.md — Executable QA, Continuity & Isolation Test Plan

**Environment:** Local macOS (no Docker) / Ephemeral Ubuntu CI (`Saisuman55/sigma-erp`, GitHub Actions) / Staging VPS (`staging-erp.sigmaschoolkhordha.com`)  
**Data Policy:** Synthetic anonymized test records only.  
**Status Legend:** `PASS` | `FAIL` | `BLOCKED` | `NOT TESTED`

---

## 1. STEP 4–6 Verification Results (2026-12-10)

**CI Run Reference:** `Saisuman55/sigma-erp` GitHub Actions Run [`48507868514`](https://github.com/Saisuman55/sigma-erp/actions/runs/48507868514) on commit `297c489bc7f20dafc630848b495c20eaab12cd6b` (`main`) — `conclusion=success` across both jobs and all steps (ephemeral Ubuntu runner).

| ID | Check | Status | Observed Evidence |
| :--- | :--- | :--- | :--- |
| **INF-01** | `sigma-erp` repo & `sigma_school` Python/JSON/Bash validation | **PASS** | Local `py_compile`, `JSON.parse`, `bash -n`, and `git init` (`1bbc0bb`) succeeded with 0 errors; re-verified in CI Job 1 (`Static, Syntax & Compose Validation`: Python syntax, JSON fixtures/DocTypes, Bash scripts, Docker Compose config) on run `48507868514`. |
| **INF-02** | Docker image build (`Containerfile`) & Compose startup | **PASS** *(Ephemeral Ubuntu CI)* | Local macOS host has no Docker Engine (`docker: command not found`). Passed in CI Job 2 (`Ephemeral Docker Build & Integration Tests`: `Build immutable Sigma ERP image` + `Start Docker Compose stack`) on run `48507868514`. |
| **INF-03** | Frappe site creation, ERPNext + Education + `sigma_school` install | **PASS** *(Ephemeral Ubuntu CI)* | Passed in CI Job 2 (`Create erp.localhost site & install ERPNext v16.63.0 + Education v16.1.0 + sigma_school`) on run `48507868514` (not run on local macOS host). |
| **INF-04** | Database migrations, Redis ping, worker & scheduler execution | **PASS** *(Ephemeral Ubuntu CI)* | Passed in CI Job 2 (`Verify Redis + installed apps + HTTP ping + sigma_school tests`) on run `48507868514` (not run on local macOS host). |
| **INF-05** | `bench backup --with-files` & restore persistence check | **PASS** *(Ephemeral Ubuntu CI)* | Passed in CI Job 2 (`Verify persistence across restart + synthetic backup/restore`) on run `48507868514` (not run on local macOS host). |

---

## 2. Executable Functional & Isolation Test Cases (Staging / Integration Wiring)

### A. Critical Continuity & Enquiry Integration (Mandatory Regression Suite)
| Case | Status | Test Steps & Expected Result |
| :--- | :--- | :--- |
| **CONT-01** | **NOT TESTED** | Submit valid synthetic enquiry on Next.js `/admissions` → HTTP `201`, row saved in Supabase `admission_enquiries`, 2 jobs in `email_outbox`, parent & admin emails delivered. *(Pending staging/integration wiring.)* |
| **CONT-02** | **NOT TESTED** | Trigger async sync worker → `sigma_school.api.enquiries.upsert_enquiry` returns `created`; `Sigma Enquiry Sync` row exists; **0** duplicate emails sent by Frappe. *(Pending staging/integration wiring.)* |
| **CONT-03** | **NOT TESTED** | Re-run sync with same `supabase_enquiry_id` → returns `duplicate_skipped`; no second `Sigma Enquiry Sync` row created. *(Pending staging/integration wiring.)* |
| **CONT-04** | **NOT TESTED** | Stop Frappe `backend` container (`docker compose stop backend`), submit new enquiry on Next.js `/admissions` → Next.js still returns `201`, Supabase saves enquiry, `email_outbox` sends parent/admin emails normally; sync job retries with backoff. *(Pending staging/integration wiring.)* |
| **CONT-05** | **NOT TESTED** | Start Frappe `backend` (`docker compose start backend`), re-run sync → previously queued enquiry syncs cleanly (`created`). *(Pending staging/integration wiring.)* |

### B. Security & Cross-Tenant Isolation (`bench run-tests` + API Checks)
| Case | Status | Test Steps & Expected Result |
| :--- | :--- | :--- |
| **SEC-01** | **NOT TESTED** | **Cross-Parent Isolation:** Guardian A calls `GET /api/resource/Student/<Child_B>` and `GET /api/resource/Fees/<Child_B_Fee>` → HTTP `403`. *(Pending staging/integration wiring.)* |
| **SEC-02** | **NOT TESTED** | **Multi-Child Guardian:** Guardian A linked to Child A1 (Class II) & Child A2 (Class VI) sees both children in `/edu-portal`, and zero other students. *(Pending staging/integration wiring.)* |
| **SEC-03** | **NOT TESTED** | **Teacher Isolation:** Teacher 1 (assigned to Class V-A) marks attendance for Class V-A (`200`), attempts to view `Fees` (`1=0` / empty) or Class IX student (`403`), and attempts to read `sigma_medical_notes` (`permlevel=1` hidden). *(Pending staging/integration wiring.)* |
| **SEC-04** | **NOT TESTED** | **Timetable Double-Booking:** Create two overlapping `Course Schedule` records for the same `Instructor` on the same date → `validate_no_teacher_overlap` throws `ValidationError`. *(Pending staging/integration wiring.)* |

### C. Core School Workflows (Synthetic Data)
| Case | Status | Test Steps & Expected Result |
| :--- | :--- | :--- |
| **FUNC-01** | **NOT TESTED** | **Student Lifecycle:** Create `Student` (Pre-Nursery – Class X), link `Guardian`, enroll in `Program`, promote to next class. *(Pending staging/integration wiring.)* |
| **FUNC-02** | **NOT TESTED** | **Fees & Reconciliation:** Generate `Fees` invoice from `Fee Structure`, record partial `Payment Entry`, apply concession, verify ERPNext General Ledger balance matches `Fees.outstanding_amount`. *(Pending staging/integration wiring.)* |
| **FUNC-03** | **NOT TESTED** | **Attendance & Exams:** Bulk mark `Student Attendance`, enter `Assessment Result` marks, verify teacher-to-principal approval workflow. *(Pending staging/integration wiring.)* |
| **OPER-01** | **PASS** *(Ephemeral Ubuntu CI)* | **Operational Resilience:** Run `docker compose restart`, verify `db-data` & `sites` persist; run `scripts/backup-restore-test.sh` and verify full restore on clean DB. *(Verified in CI Job 2 on run `48507868514`; staging VPS still `NOT TESTED`.)* |
