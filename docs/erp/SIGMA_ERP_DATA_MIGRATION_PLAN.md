# SIGMA_ERP_DATA_MIGRATION_PLAN.md — Legacy ERP Data Migration Plan

**Scope:** Migrating historical & active records from Sigma Public School's existing third-party ERP into Frappe Education (`v16.1.0`) + `sigma_school`.  
**Primary Sources:** CSV / XLSX exports (or vendor database backup if provided; no API assumed).  
**Privacy Rule:** Use **anonymized synthetic data only** during development and staging dry-runs.

---

## 1. Migration Scope & Legacy Reference Preservation

Every imported record retains its original identifier in custom read-only fields (`sigma_school/fixtures/custom_field.json`) so historical lookups and fee audits never lose traceability:

| Domain | Legacy Source | Target Frappe DocType(s) | Legacy Reference Field |
| :--- | :--- | :--- | :--- |
| Academic Years & Classes | `classes.csv` | `Academic Year`, `Program` (`Pre-Nursery`–`Class X`), `Student Group` | `Program.program_code` |
| Guardians / Parents | `parents.csv` | `Guardian` | `Guardian.legacy_guardian_id` (unique) |
| Students | `students.csv` | `Student` + `Student Guardian` + `Program Enrollment` | `Student.legacy_student_id` (unique) |
| Staff & Teachers | `staff.csv` | `Employee` + `Instructor` | `Employee.employee_number` |
| Fee Structures | `fee_structures.csv` | `Fee Category`, `Fee Structure`, `Fee Schedule` | Naming Series |
| Fee Payments & Dues | `fee_ledger.csv` | `Fees` + `Payment Entry` (ERPNext) | `Fees.legacy_receipt_no` (unique) |
| Attendance History | `attendance.csv` | `Student Attendance` | Composite `(student, date)` |
| Exam Results | `marks.csv` | `Assessment Plan` + `Assessment Result` | `(student, assessment_plan)` |
| Student Documents | `documents/` + index CSV | `File` (`is_private = 1`, attached to `Student`) | Filename + `legacy_student_id` |

---

## 2. Six-Step Import Pipeline & Data Cleaning Rules

1. **Extract & Inventory:** Export CSV/XLSX per entity; record row counts and total fee collection sums before touching Frappe.
2. **Pre-Import Validation (Python script before `bench data-import`):**
   - **Phone normalization:** Strip spaces/punctuation; validate 10-digit Indian mobile numbers (`^[6-9]\d{9}$`).
   - **Date normalization:** Convert `DD/MM/YYYY` or `DD-MM-YYYY` to ISO `YYYY-MM-DD`; reject impossible calendar dates.
   - **Class validation:** Reject any class outside `Pre-Nursery`–`Class X`.
   - **Deduplication:** Match Guardians by `(normalized_mobile, lower(email))` and Students by `(legacy_student_id)` or `(lower(student_name), dob, guardian_mobile)` — flag ambiguous matches in `migration_duplicates.csv` for Admission Office review instead of guessing.
3. **Import Order (Dependency-Safe):**
   `Academic Year` → `Program` & `Course` → `Employee` & `Instructor` → `Guardian` → `Student` (linked to Guardian) → `Student Group` & `Program Enrollment` → `Fee Category` & `Fee Structure` → `Fees` & `Payment Entry` → `Student Attendance` → `Assessment Result` → Private `File` attachments.
4. **Error Reporting:** Every failed row is written to `import_errors_<entity>.csv` with row number, legacy ID, and exact validation error; zero silent drops.
5. **Post-Import Reconciliation:**
   - Compare `COUNT(Students)` by class (`Pre-Nursery`–`Class X`) against legacy export.
   - Compare `SUM(Fees Paid)` and `SUM(Outstanding Balance)` per class and per student against the legacy fee register (`₹0.00` tolerance).
6. **Rollback:** Restore pre-migration `bench backup` snapshot (`bench --site <site> restore`) if reconciliation fails; keep legacy ERP read-only until sign-off.
