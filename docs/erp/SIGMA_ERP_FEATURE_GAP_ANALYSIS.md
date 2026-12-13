# SIGMA_ERP_FEATURE_GAP_ANALYSIS.md — Module 1–12 Classification

**Target Stack:** Frappe `v16.65.0` + ERPNext `v16.63.0` + Frappe Education `v16.1.0` + Custom App `sigma_school`  
**Classification Key:**
1. **Available Natively** — Out-of-the-box DocTypes/features in Frappe/ERPNext/Education `v16.1.0`.
2. **Available via Configuration** — Achieved via Custom Fields, Property Setters, Workflows, Role Permissions, or Naming Series.
3. **Requires Custom App (`sigma_school`)** — Python/JS/Print Format/API code in `sigma_school` (zero upstream core edits).
4. **Requires Third-Party Integration** — External gateway/service (Razorpay/UPI, SMTP/SES, optional SMS/WhatsApp, S3 backups).
5. **Not Supported / Deferred** — Excluded or deferred pending school requirements.

---

## Complete Feature Gap Matrix (Modules 1–12)

| Module | Feature / Requirement | Classification | Implementation Notes (`v16.1.0` / `sigma_school`) |
| :--- | :--- | :--- | :--- |
| **1. Student** | Admission No., Profile, Photo, DOB, Gender, Address, Status | **1. Available Natively** | `Student` DocType + Naming Series (`SPS-STU-.YYYY.-.#####`). |
| **1. Student** | Guardian, Emergency Contact, Siblings | **1. Available Natively** | `Guardian`, `Student Guardian`, `Student Sibling` child tables. |
| **1. Student** | Pre-Nursery – Class X, Section, Class Teacher Assignment | **2. Configuration** | Map `Program` = Class (`Pre-Nursery`–`Class X`), `Student Group` = Class+Section; add `class_teacher` field + `Legacy Student ID`. |
| **1. Student** | Restricted Medical/Emergency Notes & Promotion/TC Rules | **3. Custom (`sigma_school`)** | Field-level `permlevel` restriction for medical notes; K–10 bulk promotion & TC workflow. |
| **2. Admissions** | Public Web Enquiry & Email Confirmation | **4. Integration** | Retained in Next.js/Supabase (`POST /api/enquiries` + `email_outbox`); async idempotent push to Frappe (`supabase_enquiry_id`). |
| **2. Admissions** | Applicant Tracking, Review, Approval/Rejection, Duplicate Check | **2. Configuration** + **3. Custom** | `Student Applicant` + `Student Admission` + duplicate phone/DOB check & one-click enroll in `sigma_school`. |
| **3. Fees & Acc.** | Class-wise Fee Structure, Schedules, Categories, Invoices | **1. Available Natively** | `Fee Category`, `Fee Structure`, `Fee Schedule`, `Fees` integrated with ERPNext General Ledger. |
| **3. Fees & Acc.** | Concessions, Scholarships, Late Fees, Partial Payments, Refunds | **2. Configuration** + **3. Custom** | ERPNext `Payment Entry` / Credit Note + `sigma_school` concession approval workflow & late-fee rule. |
| **3. Fees & Acc.** | Sigma-Branded Fee Receipts & Student/Class/Daily Ledgers | **3. Custom (`sigma_school`)** | Jinja Print Format (`#102B52`/`#D9A441`/`#FAF8F4`) + Script Reports for daily/class/outstanding dues. |
| **3. Fees & Acc.** | Indian UPI / Online Fee Payment | **4. Integration** | Razorpay / UPI Payment Gateway integration (`frappe/payments` or `sigma_school` webhook), or offline UPI-ref + receipt initially. |
| **4. Attendance** | Daily Class/Section Attendance & Bulk Entry | **1. Available Natively** | `Student Attendance` + `Student Attendance Tool` + `Student Leave Application`. |
| **4. Attendance** | Teacher Class-Scope Lock & Authorised Correction Workflow | **2. Configuration** + **3. Custom** | Permission query restricting teachers to assigned `Student Group`s + audit-logged correction approval. |
| **5. Exams** | Terms, Subjects, Assessment Plan, Marks Entry, Grading Scale | **1. Available Natively** | `Academic Term`, `Assessment Plan`, `Assessment Result`, `Assessment Result Tool`, `Grading Scale`. |
| **5. Exams** | Teacher Verification, Principal Result Approval & Report Cards | **3. Custom (`sigma_school`)** | Approval Workflow (`Draft` → `Teacher Verified` → `Principal Approved`) + Sigma-branded printable Report Card (pending school sample). |
| **6. Timetable** | Period Config, Class/Section/Teacher Timetable, Room Allocation | **1. Available Natively** | `Course Schedule`, `Course Scheduling Tool`, `Room`. |
| **6. Timetable** | Teacher Double-Booking Prevention & Printable Timetable | **3. Custom (`sigma_school`)** | Server-side overlap validation hook + clean class/teacher print format. |
| **7. Staff** | Employee Profiles, Dept/Designation, Assigned Classes/Subjects | **1. Available Natively** | ERPNext `Employee` + Education `Instructor` + Leave/Attendance. |
| **7. Staff** | Staff Payroll | **5. Deferred** | Optional; deferred unless school management provides payroll rules and explicitly approves `frappe/hrms`. |
| **8. Portals** | Guardian & Student Portals (`/edu-portal`) | **1. Available Natively** + **3. Custom** | `v16.1.0` `/edu-portal` + strict `sigma_school` multi-child Guardian isolation tests & `#102B52`/`#D9A441`/`#FAF8F4` branding. |
| **9. Teacher UI** | Simplified Teacher Workspace (Classes, Attendance, Marks, Timetable) | **2. Configuration** + **3. Custom** | Role-scoped `Teacher` Workspace hiding Fees, Accounting, and unrelated students. |
| **10. Notices** | Internal Notices, Class Announcements, Email Alerts | **2. Configuration** + **3. Custom** | ERP internal SMTP for fee/attendance/exam alerts (separate from Next.js enquiry emails). Optional SMS/WhatsApp via **4. Integration**. |
| **11. Documents** | Private Student/Admission/Staff Files & Certificates | **1. Available Natively** + **2. Config** | Frappe `File` (`is_private = 1`) with role/guardian permission checks (no public predictable URLs). |
| **12. Reports** | Principal, Accounts, Admission & Teacher Dashboards + XLSX/PDF | **2. Configuration** + **3. Custom** | Role-specific Workspaces, Number Cards, Charts & Script Reports with CSV/XLSX/PDF export. |
