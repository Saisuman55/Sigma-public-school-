import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ClipboardList, FileText, Search } from "lucide-react";
import { AdmissionEnquiryForm } from "@/components/AdmissionEnquiryForm";
import { MobileQuickActionBar } from "@/components/MobileQuickActionBar";
import { PageBanner } from "@/components/PageBanner";
import { Card } from "@/components/ui/card";
import { getSchoolSettings } from "@/lib/data";
import { isPlaceholderValue, normalizeTelHref } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admission Enquiry Form",
  description:
    "Submit an online admission enquiry for Pre-Nursery to Class X at Sigma Public School, Khordha. Receive a reference number and callback from our School Office.",
};

export const dynamic = "force-dynamic";

export default async function AdmissionEnquiryPage() {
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
        title="Admission Enquiry Form"
        breadcrumb="Admissions / Enquiry"
        subtitle="Share your ward's details and preferred callback time. Our School Office in Khordha will get in touch to guide your campus visit."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admissions"
            className="sps-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Admissions Overview</span>
          </Link>
          <Link
            href="/admissions/apply"
            className="sps-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#F4D08A]/60 bg-[#102B52]/60 px-4 py-2 text-sm font-semibold text-[#F4D08A] hover:bg-[#102B52]"
          >
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            <span>Full Application Form</span>
          </Link>
          <Link
            href="/admissions/status"
            className="sps-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Track Status</span>
          </Link>
        </div>
      </PageBanner>

      <section className="py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Card id="enquiry-form" className="scroll-mt-36 p-5 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4F91]">
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>Online Enquiry Form</span>
            </div>
            <h2
              id="enquiry-form-heading"
              className="mt-1 font-heading text-2xl font-bold text-[#102B52]"
            >
              Submit Admission Enquiry
            </h2>
            <p className="mt-2 text-sm text-[#2B384A]">
              Fields marked with <span className="text-red-600">*</span> are
              required. No online fee or payment is collected with this enquiry.
            </p>

            <div className="mt-6">
              <AdmissionEnquiryForm
                telHref={telHref}
                whatsappUrl={whatsappUrl}
              />
            </div>
          </Card>
        </div>
      </section>

      <MobileQuickActionBar
        telHref={telHref}
        whatsappUrl={whatsappUrl}
        enquireHref="#enquiry-form"
      />
    </div>
  );
}
