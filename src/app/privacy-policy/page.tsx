import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "DPDP-aligned Privacy Policy for the official website of Sigma Public School, Khordha, Odisha.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-white">
      <section className="bg-[#102B52] py-12 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-heading text-3xl font-bold">Privacy Policy</h1>
          <p className="mt-2 text-sm text-slate-200">
            Sigma Public School, Khordha, Odisha • DPDP Act Aligned Notice
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 text-sm leading-relaxed text-slate-700 sm:px-6 lg:px-8">
        <section>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            1. Purpose of Data Collection
          </h2>
          <p className="mt-2">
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
          <p className="mt-2">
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
            3. Campus Gallery &amp; Parental Consent
          </h2>
          <p className="mt-2">
            Photographs published on the Campus Gallery are curated by the
            School Office with parental consent. Any parent or guardian who
            wishes to have a specific photograph removed may contact the School
            Office directly.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            4. Cookies &amp; Session Storage
          </h2>
          <p className="mt-2">
            Public visitors can browse all informational pages without cookies
            or user accounts. Essential authentication cookies are used solely
            on the protected School Website CMS (`/admin`) for authorized staff
            sign-in.
          </p>
        </section>
      </div>
    </div>
  );
}
