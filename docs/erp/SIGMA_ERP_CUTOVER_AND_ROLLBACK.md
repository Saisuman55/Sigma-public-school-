# SIGMA_ERP_CUTOVER_AND_ROLLBACK.md — Production Cutover & Rollback Plan

**Strict Rule:** Do **NOT** execute cutover, alter DNS, migrate live student data, or cancel the existing third-party ERP until Staging UAT and all 10 continuity/security/reconciliation gates are formally signed off.

---

## 1. Pre-Cutover Go / No-Go Checklist
- [ ] Staging VPS running pinned Frappe `v16.65.0` / ERPNext `v16.63.0` / Education `v16.1.0` + `sigma_school`.
- [ ] School-approved Report Card & Fee Receipt Print Formats signed off by Principal & Accounts.
- [ ] Mandatory Continuity Regression (`CONT-01`–`CONT-05`) passed: Next.js website + `email_outbox` unaffected during Frappe downtime.
- [ ] Cross-parent, cross-student, and teacher permission isolation (`SEC-01`–`SEC-04`) passed.
- [ ] Test migration & ₹0.00 fee ledger reconciliation completed on anonymized + staging dry-run.
- [ ] Encrypted backup & full restore test (`OPER-01`) passed.
- [ ] Staff training completed (Principal, Admission, Accounts, Teachers).

---

## 2. Controlled Cutover Weekend Procedure

| Step | Action | Owner |
| :--- | :--- | :--- |
| **1. Freeze Window** | Announce a 4–6 hour data-freeze window (e.g., Sunday `08:00–14:00 IST`) in the legacy ERP. | Principal / Admin |
| **2. Final Legacy Export** | Export complete CSV/XLSX files + full backup from the existing third-party ERP. | School Office |
| **3. Pre-Import Snapshot** | Take clean `bench backup --with-files` on the new Frappe production VPS. | Engineering |
| **4. Final Import** | Run dependency-ordered import scripts (`Guardian` → `Student` → `Fees` → `Attendance` → `Results` → `Files`). | Engineering |
| **5. Reconciliation** | Verify total active student count per class (`Pre-Nursery`–`Class X`) and `₹0.00` variance on fee paid & outstanding balances. | Accounts + Principal |
| **6. DNS & Portal Link** | Point `erp.sigmaschoolkhordha.com` `A` record to the VPS IP (TLS auto-issued) and add the portal link to `school_settings` in Next.js CMS. | Engineering |
| **7. Parallel Safety Period** | Keep the old third-party ERP in **read-only mode** for at least **30 days** before cancelling its subscription. | Principal |

---

## 3. Instant Rollback Procedure

If any critical defect (fee discrepancy, login failure, or data mismatch) is discovered during or within 48 hours of cutover:

1. **Freeze New Edits:** Put Frappe into maintenance mode (`bench --site erp.sigmaschoolkhordha.com set-maintenance-mode on`).
2. **Preserve Next.js Website:** The public website (`www.sigmaschoolkhordha.com`) and `POST /api/enquiries` + `email_outbox` continue operating normally with zero impact.
3. **Revert Staff Operations:** Direct staff back to the existing third-party ERP (still active and uncancelled).
4. **Restore & Diagnose:** Inspect Frappe logs (`docker compose logs backend`), restore pre-cutover snapshot if needed, fix on Staging, and re-schedule cutover.
