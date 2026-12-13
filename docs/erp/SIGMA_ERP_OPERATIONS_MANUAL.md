# SIGMA_ERP_OPERATIONS_MANUAL.md — Staff & Parent Operations Manual

**Institution:** Sigma Public School, Khordha, Odisha (`Pre-Nursery` to `Class X`)  
**Language:** Plain, non-technical operational guide for daily school use.

---

## 1. Role Guides

### Principal
- **Daily Overview:** Open **Dashboard** to check total student strength by class (`Pre-Nursery`–`Class X`), daily attendance summary, fee collection vs. pending dues, and pending admissions.
- **Result Approval:** Review teacher-entered marks in **Assessment Result**, verify class averages, and change status from **Teacher Verified** to **Principal Approved** before report cards are visible to parents.
- **Promotions & Transfers:** Approve end-of-year class promotions and Transfer Certificate (TC) requests.

### Admission Staff (`Sigma Admission Officer`)
- **Web Enquiries:** Enquiries submitted on `www.sigmaschoolkhordha.com` appear automatically under **Sigma Enquiry Sync** (parents already receive their confirmation email from the website).
- **Admission Workflow:** Convert an enquiry → **Student Applicant** → collect & upload private documents → mark **Approved** → create **Student** record (`SPS-STU-...`) and assign Class (`Pre-Nursery`–`Class X`) & Section (`Student Group`).

### Accounts Staff (`Sigma Accounts Officer`)
- **Fee Generation:** Run **Fee Schedule** for the term/month to generate student **Fees** invoices automatically by class.
- **Collecting Payments:** Open the student's **Fees** record → click **Create Payment Entry** → select Cash / Bank / UPI Reference → **Submit** → print the Sigma-branded **Fee Receipt**.
- **Concessions & Refunds:** Apply approved fee concessions/scholarships before invoicing, or issue a Credit Note / Refund entry with Principal approval.
- **End-of-Day Check:** Run **Daily Fee Collection Report** and export PDF/XLSX for the school register.

### Teachers (`Sigma Teacher`)
- **Attendance:** Open **Student Attendance Tool** → select your assigned Class & Section and today's date → mark Present / Absent / Leave in bulk → **Save**.
- **Marks Entry:** Open **Assessment Result Tool** → select Exam & Subject → enter marks → submit for Principal verification.
- **Timetable:** View your personal weekly schedule under **Course Schedule**. *(Teachers cannot view student fees or confidential medical notes.)*

### Parents (`Guardian` Portal — `/edu-portal`) & Students
- Sign in with your registered email & password.
- **Multi-Child Families:** Switch between your linked children at the top of the portal to view attendance, timetable, fee balance/receipts, and published report cards.

---

## 2. Backup, Restore & Disaster Recovery (IT / Admin)
- **Automated Backups:** Run daily at `02:00 IST` (`bench --site erp.sigmaschoolkhordha.com backup --with-files`), encrypted and synced off-site.
- **Quick Recovery:** If the server restarts, Docker Compose automatically restarts MariaDB, Redis, and Frappe (`restart: unless-stopped`).
- **Full Restore:** Provision a fresh VPS with the pinned `sigma-erp` image, download the latest encrypted backup, decrypt, and run `bench --site erp.sigmaschoolkhordha.com restore <db.sql.gz> --with-private-files <priv.tar> --with-public-files <pub.tar>`.
