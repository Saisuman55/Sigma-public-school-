# Privacy & Data Protection (DPDP Act, 2023 Readiness)

## 1. Data Collected & Minimization
- Public enquiries collect only parent/guardian name, 10-digit Indian mobile number, optional email, student name, interested class (Pre-Nursery–Class X), preferred callback method/time, and optional message.
- Consent version (`DPDP-2023-v1`) and `consent_recorded_at` timestamp are recorded per enquiry (`admission_enquiries`).

## 2. Client Storage (`sessionStorage`)
- `AdmissionPopup.tsx` stores a single non-identifying session flag (`sps_admission_popup_2027_28_dismissed`) in `sessionStorage` to avoid re-opening the popup after dismissal within the same browser session.
- Admin authentication uses HTTP-only Supabase SSR cookies managed by `@supabase/ssr`.

## 3. Gallery & Student Photograph Consent
- `gallery_items` tracks `consent_status` (`PENDING`, `VERIFIED`, `WITHDRAWN`), `consent_reference`, `consent_date`, `approved_by`, and `approved_at`.
- Newly uploaded gallery items default to `is_published = false` until consent is verified and published by an authorized AAL2 administrator.

## 4. Access, Correction, Export & Retention
- Enquiries are accessible only to AAL2-verified `SUPER_ADMIN`, `SCHOOL_ADMIN`, `ADMISSION_OFFICER`, and `VIEWER` accounts.
- CSV exports (`src/lib/csv.ts`) neutralize spreadsheet formula-injection prefixes and are logged in `admin_audit_logs`.
- Deletion/correction requests are handled by `SUPER_ADMIN` / `SCHOOL_ADMIN` via `/api/admin/enquiries` with audit logging.
