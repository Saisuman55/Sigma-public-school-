import { PageBanner } from "@/components/PageBanner";
import { PaymentStatusClient } from "@/components/PaymentStatusClient";

export const dynamic = "force-dynamic";

export default async function PaymentReferenceStatusPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;

  return (
    <div className="bg-[#D5CDBE] min-h-[70dvh]">
      <PageBanner
        title="Payment Status Lookup"
        breadcrumb="Admissions / Payment Status"
        subtitle="Check server-verified confirmation for your admission processing fee."
      />
      <section className="py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <PaymentStatusClient reference={decodeURIComponent(reference)} />
        </div>
      </section>
    </div>
  );
}
