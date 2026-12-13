import { PageBanner } from "@/components/PageBanner";
import { PaymentStatusClient } from "@/components/PaymentStatusClient";

export const dynamic = "force-dynamic";

export default async function PaymentReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const sp = await searchParams;
  const reference = sp.ref?.trim() || "";

  return (
    <div className="bg-[#D5CDBE] min-h-[70dvh]">
      <PageBanner
        title="Application Fee Payment Status"
        breadcrumb="Admissions / Payment Return"
        subtitle="Server-verified status for your Sigma Public School admission application fee."
      />
      <section className="py-12">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <PaymentStatusClient reference={reference} />
        </div>
      </section>
    </div>
  );
}
