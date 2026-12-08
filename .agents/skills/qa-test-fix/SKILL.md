---
name: qa-test-fix
description: Runs a full QA, CBSE compliance, security, and Playwright responsive test suite on the Sigma Public School website, fixes all detected bugs, and re-verifies until every check passes.
---

# Sigma Public School — QA Tester & Auto-Fixer

Execute these phases in order. Do not skip checks or weaken tests to pass.

## Phase 1: Static Code, Scope & Build Audit
1. Search `src/` for any accidental mentions of `Class XI`, `Class XII`, `Senior Secondary`, or `PGT`. Remove/fix immediately (strictly Pre-Nursery to Class X and TGT/PRT/NTT only).
2. Search `src/` for insecure `http://www.sigmapublicschool.org` hotlinks and replace with local `public/school-assets/` paths or Supabase Storage URLs.
3. Search `src/` for glaring `bg-white` or `bg-[#F8FAFC]` page wrappers and align them with the warm low-glare palette (`#F3F0E8` canvas, `#FAF8F4` cards, `#EFECE4` nested cards, `#DBD5C9` borders).
4. Run `npm run lint` and `npm run build` and fix every TypeScript, ESLint, or Next.js build error.

## Phase 2: Automated Playwright Verification (`http://localhost:3000`)
Start the production server (`npm run start`) and run Playwright (install Chromium via `npx playwright install chromium` if needed) to verify:
1. **Routes & Assets:** All 12 public routes (`/`, `/about`, `/academics`, `/mandatory-public-disclosure`, `/facilities`, `/activities`, `/gallery`, `/news`, `/admissions`, `/contact`, `/privacy-policy`, `/terms`), `/sitemap.xml`, and `/robots.txt` return HTTP `200`, with 0 console errors, 0 uncaught page errors, and 0 broken images (`naturalWidth === 0`).
2. **Responsive & Overflow:** Capture screenshots at Desktop (`1440x900`) and Mobile (`390x844`). Confirm `scrollWidth <= innerWidth` on mobile, the **Mandatory Public Disclosure** button is visible above the fold on both viewports, and interactive drawers/tabs/accordions/lightboxes work cleanly.
3. **CBSE Disclosure:** Confirm `/mandatory-public-disclosure` renders Sections A–E in Appendix-IX order with working jump links, Class X results only, TGT/PRT/NTT only, and zero broken PDF links (`HTTP 200` or non-clickable `Pending Upload` / `Not Applicable` badge).
4. **Enquiry API & Abuse Checks:** Confirm `POST /api/enquiries` returns `400` for invalid phone numbers (`12345`), unchecked DPDP consent, missing required fields, and filled honeypot (`website_url`).
5. **Admin & Security:** Confirm `/admin`, `/admin/settings`, `/admin/disclosure`, `/admin/notices`, and `/admin/enquiries` redirect logged-out users to `/admin/login`. Confirm `/` returns `x-frame-options: DENY`, `x-content-type-options: nosniff`, and `referrer-policy: strict-origin-when-cross-origin`.

## Phase 3: Fix, Re-Test & Report
1. Fix the root cause of every defect found in Phases 1–2.
2. Re-run `npm run lint`, `npm run build`, and Playwright until 100% of checks pass with 0 errors.
3. Stop the local server cleanly and output a concise **QA Test & Fix Report** table (`Check Category | Status | Issues Found & Fixes Made`) plus `git diff --stat`.
4. Do NOT run `git push` until the user approves the report.
