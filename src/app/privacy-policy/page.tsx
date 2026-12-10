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
            collects personal information solely when a parent or guardian
            voluntarily submits the Admission Enquiry Form (parent/guardian name,
            mobile number, optional email, prospective student name, and
            interested class from Pre-Nursery to Class X). This information is
            used exclusively by the School Office to respond to admission
            enquiries and coordinate campus visits.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            2. Data Retention &amp; Security
          </h2>
          <p className="mt-2 max-w-prose">
            Admission enquiry records are stored securely with restricted
            access limited to authorized school office administrators. Enquiry
            data is retained only for the duration of the relevant admission
            cycle and is never sold, rented, or shared with third-party
            marketers. Parents may request correction or deletion of their
            enquiry data by contacting the School Office.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            3. Staff Disclosure &amp; Child Data Protection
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
            4. Campus Gallery &amp; Parental Consent
          </h2>
          <p className="mt-2 max-w-prose">
            Photographs published on the Campus Gallery are curated by the
            School Office with parental consent. Any parent or guardian who
            wishes to have a specific photograph removed may contact the School
            Office directly.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            5. Cookies &amp; Session Storage
          </h2>
          <p className="mt-2 max-w-prose">
            Public visitors can browse all informational pages without cookies
            or user accounts. Essential authentication cookies are used solely
            on the protected School Administration Portal for authorized staff
            sign-in.
          </p>
        </section>
        </div>
      </div>
    </div>
  );
}
