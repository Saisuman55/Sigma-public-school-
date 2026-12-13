import type { Metadata } from "next";
import { PageBanner } from "@/components/PageBanner";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "DPDP-aligned Privacy Policy for the official website of Sigma Public School, Khordha, Odisha.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-[#D5CDBE]">
      <PageBanner
        title="Privacy Policy"
        breadcrumb="Privacy Policy"
        subtitle="Sigma Public School, Khordha, Odisha • DPDP Act Aligned Notice"
      />

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="animate-fade-up space-y-6 break-words [overflow-wrap:anywhere] rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-6 text-sm leading-relaxed text-[#2B384A] sm:p-8">
        <section>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            1. Purpose of Data Collection
          </h2>
          <p className="mt-2 max-w-prose">
            This official website of Sigma Public School, Khordha, Odisha
            collects personal information solely when a parent or lawful guardian
            voluntarily submits the Admission Enquiry Form or completes the
            Online Admission Application Form (student particulars, parent/guardian
            contact details, previous academic history where applicable, and
            supporting document copies). This information is used exclusively by
            authorized School Office staff and the Principal to evaluate
            admission eligibility, verify original documents, and communicate with
            parents/guardians.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            2. Verifiable Parental Consent (DPDP Act, 2023 &amp; Rules, 2025)
          </h2>
          <p className="mt-2 max-w-prose">
            Under Section 9 of the Digital Personal Data Protection (DPDP) Act,
            2023 and Rule 10 of the DPDP Rules, 2025 (scheduled for full
            enforcement from 13 May 2027), children&apos;s personal data is
            processed only with parental/lawful-guardian consent. Online admission
            sessions are authenticated via parent email OTP, and adult parent or
            guardian identity is verified in person at the School Office prior to
            final enrolment. No child tracking, behavioural profiling, or
            targeted advertising is ever performed.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            3. Data Retention, Private Storage &amp; Parent Rights
          </h2>
          <p className="mt-2 max-w-prose">
            Admission enquiry and application records, along with uploaded
            document copies, are stored in private, role-restricted storage with
            MFA-protected administrative access and short-lived signed links.
            Accessibility or learning-support notes are kept strictly
            confidential for Principal/Counsellor review. Non-enrolled enquiry
            and application data is retained only for the relevant admission
            cycle, while enrolled student records are retained per statutory
            CBSE/Odisha register requirements. Data is never sold, rented, or
            shared with third-party marketers. Parents may request access,
            correction, or erasure of their data by contacting the School Office.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            4. Staff Disclosure &amp; Child Data Protection
          </h2>
          <p className="mt-2 max-w-prose">
            In compliance with CBSE norms and the DPDP Act, 2023, no student
            personal data (names, admission numbers, or parent phone numbers) is
            ever published on public pages or public PDFs. Teaching staff
            qualification disclosures publish only Name, Designation, and
            Qualification—never personal phone numbers or home addresses.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            5. Campus Gallery &amp; Separate Optional Media Consent
          </h2>
          <p className="mt-2 max-w-prose">
            Optional consent for using student photographs or event videos in
            school newsletters or the Campus Gallery is collected separately from
            admission-processing consent and is never required for admission.
            Any parent or guardian who wishes to withdraw consent or have a
            specific photograph removed may contact the School Office directly.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            6. Cookies &amp; Session Storage
          </h2>
          <p className="mt-2 max-w-prose">
            Public visitors can browse all informational pages without tracking
            cookies. Essential HttpOnly session cookies are used solely for
            authenticated parent admission-form sessions and the protected
            School Administration Portal.
          </p>
        </section>
        </div>
      </div>
    </div>
  );
}
