import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FileCheck2 } from "lucide-react";
import { AcademicCalendarClient } from "@/components/AcademicCalendarClient";
import { MobileQuickActionBar } from "@/components/MobileQuickActionBar";
import { PageBanner } from "@/components/PageBanner";
import { getSchoolSettings } from "@/lib/data";
import { isPlaceholderValue, normalizeTelHref } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Academic Calendar & Downloads",
  description:
    "Indicative academic calendar (2027–28), exam & PTM schedule milestones, and key school document links for Sigma Public School, Khordha.",
};

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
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
        title="Academic Calendar & Downloads"
        breadcrumb="Calendar"
        subtitle="Session 2027–28 indicative milestones, assessment windows, PTMs, and quick access to key school documents."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/news"
            className="sps-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
          >
            <span>Latest Official Notices</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/admissions/status"
            className="sps-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#F4D08A]/60 bg-[#102B52]/60 px-4 py-2 text-sm font-semibold text-[#F4D08A] hover:bg-[#102B52]"
          >
            <FileCheck2 className="h-4 w-4" aria-hidden="true" />
            <span>Track Admission Status</span>
          </Link>
        </div>
      </PageBanner>

      <section className="py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <AcademicCalendarClient />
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
