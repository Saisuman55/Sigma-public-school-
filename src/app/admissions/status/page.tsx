import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { AdmissionStatusTracker } from "@/components/AdmissionStatusTracker";
import { MobileQuickActionBar } from "@/components/MobileQuickActionBar";
import { PageBanner } from "@/components/PageBanner";
import { getSchoolSettings } from "@/lib/data";
import { isPlaceholderValue, normalizeTelHref } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Track Admission Application Status",
  description:
    "Securely check the review, document verification, and admission decision status of your Sigma Public School, Khordha application.",
};

export const dynamic = "force-dynamic";

export default async function AdmissionStatusPage() {
  const settings = await getSchoolSettings();
  const hasPhone =
    !isPlaceholderValue(settings.phone) && normalizeTelHref(settings.phone) !== "";
  const telHref = hasPhone ? normalizeTelHref(settings.phone) : "";
  const whatsappDigits = !isPlaceholderValue(settings.whatsapp_number)
    ? settings.whatsapp_number.replace(/\D/g, "")
    : "";
  const whatsappUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits}`
    : "";

  return (
    <div className="bg-[#D5CDBE] pb-20 md:pb-0">
      <PageBanner
        title="Track Admission Status"
        breadcrumb="Admissions / Status"
        subtitle="Check your submitted application's review progress, document status, physical verification, and final decision."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admissions"
            className="sps-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Admissions</span>
          </Link>
          <Link
            href="/admissions/apply"
            className="sps-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#F4D08A]/60 bg-[#102B52]/60 px-4 py-2 text-sm font-semibold text-[#F4D08A] hover:bg-[#102B52]"
          >
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            <span>Online Application Form</span>
          </Link>
        </div>
      </PageBanner>

      <section className="py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <AdmissionStatusTracker telHref={telHref} whatsappUrl={whatsappUrl} />
        </div>
      </section>

      <MobileQuickActionBar
        telHref={telHref}
        whatsappUrl={whatsappUrl}
        enquireHref="/admissions#enquiry-form"
      />
    </div>
  );
}
