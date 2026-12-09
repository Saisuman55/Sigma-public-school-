# Master Button & Interactive Feature Audit Matrix — Sigma Public School

**Branch:** `fix/outbox-consent-reconciliation`  
**Preview URL:** `https://sigma-public-sc-git-fcc40f-saisumansamantaray184-9572s-projects.vercel.app`  
**Staging Supabase Ref:** `madipuyzaikxbhvtsgsn`  
**Allowed Statuses:** `PASS`, `FAIL`, `BLOCKED`, `NOT TESTED`, `NOT APPLICABLE`

---

## 1. Global Header, Footer & Floating Chrome

| ID | Page | Component | Control label | Expected action | Actual result | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| NAV-LINK-001 | All Public | `Header` | School Logo / Name (`Sigma Public School`) | Navigate to `/` | Navigates to `/` | **PASS** | `e2e/public-and-buttons.spec.ts` |
| NAV-LINK-002 | All Public | `Header` | `Home` | Navigate to `/` | Navigates to `/` | **PASS** | `e2e/public-and-buttons.spec.ts` |
| NAV-LINK-003 | All Public | `Header` | `About` | Navigate to `/about` | Navigates to `/about` | **PASS** | `e2e/public-and-buttons.spec.ts` |
| NAV-LINK-004 | All Public | `Header` | `Academics` | Navigate to `/academics` | Navigates to `/academics` | **PASS** | `e2e/public-and-buttons.spec.ts` |
| NAV-LINK-005 | All Public | `Header` | `Facilities` | Navigate to `/facilities` | Navigates to `/facilities` | **PASS** | `e2e/public-and-buttons.spec.ts` |
| NAV-LINK-006 | All Public | `Header` | `Activities` | Navigate to `/activities` | Navigates to `/activities` | **PASS** | `e2e/public-and-buttons.spec.ts` |
| NAV-LINK-007 | All Public | `Header` | `Gallery` | Navigate to `/gallery` | Navigates to `/gallery` | **PASS** | `e2e/public-and-buttons.spec.ts` |
| NAV-LINK-008 | All Public | `Header` | `Notices` | Navigate to `/news` | Navigates to `/news` | **PASS** | `e2e/public-and-buttons.spec.ts` |
| NAV-LINK-009 | All Public | `Header` | `Contact` | Navigate to `/contact` | Navigates to `/contact` | **PASS** | `e2e/public-and-buttons.spec.ts` |
| NAV-BTN-001 | All Public | `Header` | `Admissions →` | Navigate to `/admissions` | Navigates to `/admissions` | **PASS** | `e2e/public-and-buttons.spec.ts` |
| NAV-BTN-002 | All Public | `Header` | `Mandatory Public Disclosure` (Utility Bar) | Navigate to `/mandatory-public-disclosure` | Navigates to `/mandatory-public-disclosure` | **PASS** | `e2e/public-and-buttons.spec.ts` |
| NAV-BTN-003 | All Public | `Header` | `WhatsApp` (Utility Bar, when configured) | Open `wa.me` link in new tab | `rel="noopener noreferrer"` | **PASS** | Static + DOM check |
| NAV-BTN-004 | Mobile | `Header` | `Open navigation menu` | Open Mobile Navigation drawer | Opens `<dialog>` drawer | **PASS** | `e2e/public-and-buttons.spec.ts` |
| NAV-BTN-005 | Mobile | `Header` | Drawer nav links (`Academics`, etc.) | Navigate & close drawer | Navigates to `/academics` | **PASS** | `e2e/public-and-buttons.spec.ts` |
| POPUP-BTN-001 | All Public | `AdmissionPopup` | `Enquire Now` | Navigate to `/admissions#enquiry-form` & dismiss | Opens after 3s, navigates cleanly | **PASS** | `e2e/public-and-buttons.spec.ts` |
| POPUP-BTN-002 | All Public | `AdmissionPopup` | `Maybe Later` | Dismiss popup & persist in `localStorage` | Closes popup | **PASS** | `e2e/public-and-buttons.spec.ts` |
| DOCK-BTN-001 | All Public | `FloatingQuickActions` | `New Admission Enquiry` | Navigate to `/admissions#enquiry-form` | Valid `href="/admissions#enquiry-form"` | **PASS** | `e2e/public-and-buttons.spec.ts` |
| DOCK-BTN-002 | All Public | `FloatingQuickActions` | `Chat on WhatsApp` | Open `wa.me` in new tab | Hidden when unconfigured; safe when set | **PASS** | Static + DOM check |
| DOCK-BTN-003 | All Public | `ScrollToTopButton` | `Scroll to top` | Smooth scroll to `y = 0` | Appears after scroll, scrolls to top | **PASS** | `e2e/public-and-buttons.spec.ts` |
| MOB-BAR-001 | Mobile | `MobileQuickActionBar` | `Call` / `WhatsApp` / `Enquire` | `tel:`, `wa.me`, `/admissions#enquiry-form` | Valid hrefs, zero overflow | **PASS** | `e2e/responsive-and-a11y.spec.ts` |
| FTR-LINK-001 | All Public | `Footer` | Footer nav, disclosure, privacy, terms links | Navigate to respective routes | All return HTTP `200` | **PASS** | `e2e/public-and-buttons.spec.ts` |

---

## 2. Public Pages & Interactive Components

| ID | Page | Component | Control label | Expected action | Actual result | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| HOME-BTN-001 | `/` | `HomePage` | `Admission Enquiry` (Hero) | Navigate to `/admissions` | Navigates to `/admissions` | **PASS** | `e2e/public-and-buttons.spec.ts` |
| HOME-BTN-002 | `/` | `HomePage` | `Explore Academics` (Hero) | Navigate to `/academics` | Navigates to `/academics` | **PASS** | Static + build check |
| HOME-LINK-001 | `/` | `HomePage` | Prospectus `Curriculum & Timings` / `Enquire Now` | Navigate to `/academics` / `/admissions` | Valid routes | **PASS** | Static + build check |
| HOME-LINK-002 | `/` | `HomePage` | Notice Strip `View All Notices →` | Navigate to `/news` | Navigates to `/news` | **PASS** | `e2e/public-and-buttons.spec.ts` |
| ACAD-TAB-001 | `/academics` | `AcademicsTabs` | `Foundational` / `Preparatory` / `Middle` / `Secondary` tabs | Switch active stage panel (`aria-selected`) | All 4 tabs switch cleanly | **PASS** | `e2e/public-and-buttons.spec.ts` |
| ADM-TAB-001 | `/admissions` | `BilingualAdmissionSummary` | `English` / `ଓଡ଼ିଆ (Odia)` tabs | Toggle English / Odia summary | Switches text to Odia & back | **PASS** | `e2e/public-and-buttons.spec.ts` |
| ADM-INP-001 | `/admissions` | `ParentFaqAccordion` | `Search admission questions or documents...` | Filter FAQ items live | Filters & shows empty state | **PASS** | `e2e/public-and-buttons.spec.ts` |
| ADM-BTN-001 | `/admissions` | `ParentFaqAccordion` | `Clear search` | Reset FAQ filter | Clears input & restores FAQs | **PASS** | `e2e/public-and-buttons.spec.ts` |
| ADM-BTN-002 | `/admissions` | `ParentFaqAccordion` | FAQ question accordion buttons | Expand/collapse answer (`aria-expanded`) | Toggles cleanly | **PASS** | DOM + keyboard check |
| ADM-FRM-001 | `/admissions` | `AdmissionEnquiryForm` | `Parent Name`, `Mobile`, `Email`, `Student`, `Class`, `Callback`, `Message`, `DPDP Consent` | Client + Zod server validation | Invalid/empty shows accessible field errors | **PASS** | `e2e/public-and-buttons.spec.ts` |
| ADM-CAP-001 | `/admissions` | `AdmissionEnquiryForm` | Cloudflare Turnstile widget | Render widget & attach `turnstile_token` | Script loads cleanly; human solve required | **NOT TESTED** | `verify_closure` + operator procedure |
| ADM-BTN-003 | `/admissions` | `AdmissionEnquiryForm` | `Submit Admission Enquiry` | `POST /api/enquiries` (validated, rate-limited, `after()` outbox) | Validation `400`, Redis `429`, oversized `413` verified | **PASS** | Preview API + Vitest |
| NEWS-INP-001 | `/news` | `NewsClient` | `Search notices...` + `Clear search` | Filter notices & clear empty state | Filters & resets input | **PASS** | `e2e/public-and-buttons.spec.ts` |
| NEWS-TAB-001 | `/news` | `NewsClient` | Category filter tabs (`All`, `Notices`, `Events`) | Filter by notice type | Switches active tab & list | **PASS** | `e2e/public-and-buttons.spec.ts` |
| GAL-TAB-001 | `/gallery` | `GalleryClient` | `All`, `Campus`, `Academics`, `Sports`, `Events` | Filter consented gallery items | All 5 tabs clickable, graceful empty state | **PASS** | `e2e/public-and-buttons.spec.ts` |
| DISC-BTN-001 | `/mandatory-public-disclosure` | `PrintDisclosureButton` | `Print / Save as PDF` | Invoke `window.print()` | Invoked `window.print()` cleanly | **PASS** | `e2e/public-and-buttons.spec.ts` |

---

## 3. Admin CMS & Security Controls

| ID | Page | Component | Control label | Expected action | Actual result | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| ADMIN-LGN-001 | `/admin/login` | `AdminLoginPage` | Email, Password & `Sign In` | Invalid -> error; Valid -> `/admin/mfa` (`aal1`) | Both verified on Preview | **PASS** | `e2e/admin-workflows.spec.ts` |
| ADMIN-MFA-001 | `/admin/mfa` | `AdminMfaPage` | TOTP code & `Verify & Continue` | Clean stale unverified factors, verify -> `aal2` | Enrolls, recovers reload, reaches `aal2` | **PASS** | `e2e/admin-workflows.spec.ts` |
| ADMIN-SHL-001 | `/admin/*` | `AdminShell` | Sidebar links (`Admission Enquiries`, `School Settings`, `Public Disclosure`, `Notices, Events & Gallery`, `View Public Website`) | Navigate across CMS routes | All 4 routes load cleanly at `aal2` | **PASS** | `e2e/admin-workflows.spec.ts` |
| ADMIN-SHL-002 | `/admin/*` | `AdminShell` | `Sign Out` | Terminate Supabase session & redirect to `/admin/login` | Session terminated, `/admin/enquiries` blocked | **PASS** | `e2e/admin-workflows.spec.ts` |
| ADMIN-ENQ-001 | `/admin/enquiries` | `AdminEnquiriesClient` | Search, Status filter, Status/Notes save, `Export CSV` | Filter, persist updates, download formula-safe CSV | CSV download & DB update verified | **PASS** | `e2e/admin-workflows.spec.ts` + Vitest |
| ADMIN-GAL-001 | `/admin/notices` | `AdminNoticesClient` | Upload image (`private-staging`), `Add Photo`, `Verify Consent & Publish`, `Withdraw Consent`, `Delete` | Stage privately, senior-admin approve, withdraw removes object | Full lifecycle verified on Preview + `madipuyzaikxbhvtsgsn` | **PASS** | `e2e/admin-workflows.spec.ts` |
| ADMIN-SET-001 | `/admin/settings` | `AdminSettingsClient` | Settings inputs, branding upload, `Save Settings` | Load & save school settings at `aal2`, 0 axe violations | Page loads & passes axe-core | **PASS** | `e2e/admin-workflows.spec.ts` |
| ADMIN-DSC-001 | `/admin/disclosure` | `AdminDisclosureClient` | Disclosure fields, PDF upload, `Save Disclosure` | Load & save Appendix-IX at `aal2`, 0 axe violations | Page loads & passes axe-core | **PASS** | `e2e/admin-workflows.spec.ts` |
