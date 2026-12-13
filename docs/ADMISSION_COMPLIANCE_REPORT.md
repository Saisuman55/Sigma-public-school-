# Sigma Public School — CBSE & Odisha Admission Compliance Report

**Branch:** `fix/disable-public-online-payments`  
**Academic Session:** 2027–28 (Pre-Nursery to Class X)  
**Payment Policy:** Online payment collection remains completely disabled.

---

## 1. Internal Regulatory Compliance Matrix

| Requirement | Official Source | Applicable Classes | Previous Implementation | Upgrade Implemented |
|---|---|---|---|---|
| **Class I Minimum Age & Cut-off Date (NEP 2020 / Odisha)** | Odisha School & Mass Education Dept. NEP 2020 alignment (6+ yrs for Class I; 1 September cut-off extension) | Pre-Nursery – Class X | Indicative text only (`computeAgeOnCutoffDate`); no hard or borderline server enforcement | Added `evaluateClassAgeEligibility()` in `src/lib/validation/admission-application.ts` and enforced on both client (`CbseAdmissionForm.tsx`) and server (`POST /api/admissions/apply`): hard-blocks invalid ages, flags borderline cases (within 18 mos) for mandatory School Office manual review (`principal_review_required = true`) |
| **Class IX & X Admission Cut-off (31 August) & Attendance** | CBSE Examination Bye-Laws Rule 6.5 (`cbse.gov.in`) | Class IX, Class X | Checkbox `rule_6_5_post_cutoff` present | Preserved Rule 6.5 notice and post-cutoff flag; triggers `principal_review_required = true` in RPC |
| **Class X Direct Admission Restriction (Two-Year Integrated Course)** | CBSE Examination Bye-Laws Rule 7.3 (`cbse.gov.in`) | Class X | Transfer reason required; Registration No. optional | Made both `previous_board_reg_no` (Class IX CBSE/Board Reg. No.) and `rule_7_3_transfer_reason` mandatory for Class X on client & server, routing to Principal-level review |
| **No Capitation Fee / No Screening Procedure** | RTE Act, 2009 Section 13 | Pre-Nursery – Class VIII | Notice in letterhead | Preserved Section 13 notice without claiming prohibition of all non-capitation fees |
| **RTE 25% Reserved Seats (Odisha Paradarshi)** | RTE Act, 2009 Section 12(1)(c) & Odisha RTE Rules (`rteparadarshi.odisha.gov.in/odisha`) | Entry-level class (subject to school category confirmation) | No dedicated public RTE information page | Created `/rte-admissions` explaining entry-level seats, eligibility, documents, official Odisha RTE Paradarshi portal, BEO/DEO grievance process, and management confirmation note |
| **Verifiable Parental Consent & Separate Optional Media Consent** | DPDP Act, 2023 (Section 9) & DPDP Rules, 2025 (Rule 10; effective 13 May 2027) | All minors (< 18 years) | Self-attested adult checkbox only; no separate media consent | Added plain-language Privacy Notice summary in Section E, explicit OTP + in-person adult ID verification description, updated `/privacy-policy`, and added separate unchecked-by-default `media_publicity_consent` |
| **UIDAI / Data Minimization (No Mandatory Aadhaar Upload)** | UIDAI guidelines & DPDP data minimization | All classes | Aadhaar excluded by default | Preserved; alternative residential address & age-proof manual review supported |

---

## 2. Form, Backend, Admin & Print Upgrades

1. **Section A (Student Particulars):** Live class-wise age eligibility badge (`eligible` / `borderline` / `ineligible`), dynamic session start-year cut-off calculation, and borderline manual-review request + note.
2. **Section B (Parent / Lawful Guardian):** Preserves optional Father/Mother with at-least-one parent or lawful guardian rule; enforces `guardian_relationship` when `guardian_name` is entered; clarifies verified email usage for OTP session & confirmation.
3. **Section C (Previous Academic Record):** Friendly first-time entrant notice for Pre-Primary & Class I; expanded fields for Classes II–X (and optional Class I): `previous_school_address`, `previous_school_recognition`, `last_class_passed`, `previous_academic_session`, `previous_result_summary`, `tc_number`, `tc_issue_date`, and `transfer_reason`.
4. **Section D (Documents & Physical Verification):** Private Supabase storage, magic-byte validation, short-lived signed URLs, and clear notice that digital copies do not replace original physical verification.
5. **Section E (Declarations, Privacy & Submission):** Plain-language Privacy Notice summary, explicit Admission Decision Disclaimer, DPDP 2023/2025 verifiable parental consent workflow, and separate optional `media_publicity_consent`.
6. **Database Migration (`20261214000003_cbse_odisha_compliance_upgrades.sql`):** Backward-compatible column additions + updated `create_admission_application_with_outbox` RPC with documented rollback SQL. Applied to Staging Supabase (`madipuyzaikxbhvtsgsn`) only.
7. **Admin Portal (`/admin/admissions`):** Removed remaining `₹100` fee collection card; added `Eligibility Review Pending`, `Awaiting Principal Review`, `Approved Applications`, `Rejected Applications`, and `Class-wise Counts` strip.
8. **A4 Print Layout (`src/app/globals.css` & `CbseAdmissionForm.tsx`):** Removed `section { break-inside: avoid; }` that caused blank gaps across pages 1, 2, and 5; added `@page` A4 portrait margins + page counter footer and compact black-and-white print input styling.
9. **Remaining `₹100` Text Cleanup:** Cleaned up remaining public/admin references in `FeeStructureTable.tsx`, `fallback-data.ts`, `document-security.ts`, and `admin/admissions/decisions/page.tsx`.

---

## 3. Items Requiring School Management / Legal Confirmation

1. **School Placeholders:** `affiliation_no`, `school_code`, and `pin_code` in `school_settings` / `disclosure_info` remain administrator-maintained until confirmed by the School Office (never fabricated).
2. **School Category & RTE 12(1)(c) Applicability:** School Management should confirm recognized school category / minority status (if any) and exact entry-level seat matrix under Odisha RTE Paradarshi for Session 2027–28.
3. **Odisha 2027–28 Age Notification:** Confirm whether the School follows the 1 September cut-off or an updated Odisha S&ME / CBSE circular for 2027–28 via `school_settings.admission_age_cutoff_month` / `admission_age_cutoff_day`.
4. **DPDP Rules 2025 (May 13, 2027):** Confirm whether DigiLocker / government identity token integration will be added prior to the 13 May 2027 commencement deadline alongside email OTP + in-person office ID verification.
