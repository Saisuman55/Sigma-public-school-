import type { Metadata } from "next";
import { PageBanner } from "@/components/PageBanner";

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "Website Terms of Use for Sigma Public School, Khordha, Odisha.",
};

export default function TermsPage() {
  return (
    <div className="bg-[#D5CDBE]">
      <PageBanner
        title="Terms of Use"
        breadcrumb="Terms of Use"
        subtitle="Sigma Public School, Khordha, Odisha"
      />

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="animate-fade-up space-y-6 break-words [overflow-wrap:anywhere] rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-6 text-sm leading-relaxed text-[#2B384A] sm:p-8">
        <section>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            1. Informational Purpose
          </h2>
          <p className="mt-2 max-w-prose">
            This website provides official public information about Sigma
            Public School, Khordha, Odisha (Pre-Nursery to Class X), including
            academics, facilities, mandatory public disclosures, notices, and
            admission enquiries. Submitting an online Admission Enquiry does not
            constitute confirmed admission; all admissions remain subject to
            document verification and School Office guidelines.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            2. Intellectual Property
          </h2>
          <p className="mt-2 max-w-prose">
            All official school branding, text, circulars, and photographs
            published on this website belong to Sigma Public School, Khordha,
            and may not be reproduced or redistributed without prior written
            permission from the School Office.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-lg font-bold text-[#102B52]">
            3. External Links
          </h2>
          <p className="mt-2 max-w-prose">
            Where optional links to third-party portals or maps are provided,
            they open in a separate browser tab and are governed by their
            respective service terms and privacy policies.
          </p>
        </section>
        </div>
      </div>
    </div>
  );
}
