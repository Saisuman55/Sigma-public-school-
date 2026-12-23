import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { AdmissionFeeGate } from "@/components/AdmissionFeeGate";
import { MobileQuickActionBar } from "@/components/MobileQuickActionBar";
import { PageBanner } from "@/components/PageBanner";
import { DEFAULT_DOCUMENT_REQUIREMENTS } from "@/lib/admissions/document-security";
import { getDisclosureInfo, getSchoolSettings } from "@/lib/data";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { AdmissionDocumentRequirement } from "@/lib/types";
import { isPlaceholderValue, normalizeTelHref } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admission Application Form (Pre-Nursery to Class X)",
  description:
    "Official Sigma Public School Admission Application Form (CBSE and applicable Odisha requirements aligned) for Pre-Nursery to Class X.",
};

export const dynamic = "force-dynamic";

export default async function AdmissionsApplyPage() {
  const [settings, disclosure, supabase] = await Promise.all([
    getSchoolSettings(),
    getDisclosureInfo(),
    createServerSupabaseClient(),
  ]);

  let documentRequirements: AdmissionDocumentRequirement[] =
    DEFAULT_DOCUMENT_REQUIREMENTS;
  if (supabase) {
    const { data: reqRows } = await supabase
      .from("admission_document_requirements")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    if (reqRows && reqRows.length > 0) {
      documentRequirements = reqRows as AdmissionDocumentRequirement[];
    }
  }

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
        title="Admission Application Form"
        breadcrumb="Admissions / Apply"
        subtitle="Complete the Sigma Public School Admission Application Form (CBSE and applicable Odisha requirements aligned) for Pre-Nursery to Class X."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admissions#enquiry-form"
            className="sps-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Quick Admission Enquiry</span>
          </Link>
          <Link
            href="/rte-admissions"
            className="sps-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#F4D08A]/60 bg-[#102B52]/60 px-4 py-2 text-sm font-semibold text-[#F4D08A] hover:bg-[#102B52]"
          >
            <span>RTE Section 12(1)(c) Info</span>
          </Link>
          <Link
            href="/admissions/status"
            className="sps-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
          >
            <span>Track Application Status</span>
          </Link>
        </div>
      </PageBanner>

      <section className="py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="no-print flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#102B52]">
            <ClipboardList className="h-4 w-4 text-[#1D4F91]" aria-hidden="true" />
            <span>Step 1 — Online Admission Application</span>
          </div>

          <AdmissionFeeGate
            settings={settings}
            disclosure={disclosure}
            telHref={telHref}
            whatsappUrl={whatsappUrl}
            documentRequirements={documentRequirements}
          />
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
