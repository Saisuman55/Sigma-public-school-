import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  Compass,
  Eye,
  HeartHandshake,
  History,
  Target,
  UserCheck,
} from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { Reveal } from "@/components/Reveal";
import { getSchoolSettings } from "@/lib/data";
import { isPlaceholderValue, isSafeLinkUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about Sigma Public School, Khordha, Odisha (Est. 1994) — our history, vision, mission, Principal's message, and teaching methodology for Pre-Nursery to Class X.",
};

export default async function AboutPage() {
  const settings = await getSchoolSettings();
  const hasPrincipalName = !isPlaceholderValue(settings.principal_name);
  const hasPrincipalQual = !isPlaceholderValue(
    settings.principal_qualification
  );
  const principalDisplayName = hasPrincipalName
    ? settings.principal_name
    : "Office of the Principal";
  const principalDisplayQual = hasPrincipalQual
    ? settings.principal_qualification
    : "Sigma Public School, Khordha";

  return (
    <div className="bg-[#D5CDBE]">
      <PageBanner
        title={`About ${settings.school_name}`}
        breadcrumb="About Us"
        subtitle={`Est. ${settings.established_year} in Khordha, Odisha — three decades of commitment to foundational learning, conceptual clarity, and character development from Pre-Nursery to Class X.`}
      />

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
        {/* School History */}
        <Reveal>
          <section className="rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-6 sm:p-8">
            <div className="grid gap-8 md:grid-cols-12 md:items-center">
              <div className="md:col-span-8">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4F91]">
                  <History className="h-4 w-4" aria-hidden="true" />
                  <span>Our Heritage (Est. 1994)</span>
                </div>
                <h2 className="mt-2 font-heading text-2xl font-bold text-[#1E2A3A]">
                  School History
                </h2>
                <p className="mt-3 max-w-prose text-sm leading-relaxed text-[#2B384A] sm:text-base">
                  {settings.about_history}
                </p>
              </div>

              <div className="flex justify-center md:col-span-4 md:justify-end">
                <div className="relative flex size-44 items-center justify-center rounded-full border-2 border-dashed border-[#D9A441]/70 bg-[#D4CCB9]/60 p-3 shadow-inner sm:size-48">
                  <div className="animate-slow-spin flex size-36 items-center justify-center overflow-hidden rounded-full border-4 border-[#D9A441] bg-white shadow-lg ring-4 ring-[#102B52]/10 sm:size-40">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={settings.logo_url || "/school-assets/logo.jpg"}
                      alt={`${settings.school_name} official emblem`}
                      className="h-full w-full object-contain"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        </Reveal>

        {/* Vision & Mission */}
        <section className="grid gap-6 md:grid-cols-2">
          <Reveal delayMs={0}>
            <div className="h-full rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-6 shadow-xs transition-[transform,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#1D4F91]/60 sm:p-7">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#102B52] text-[#D9A441]">
                <Eye className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-heading text-xl font-bold text-[#1E2A3A]">
                Our Vision
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#2B384A] sm:text-base">
                {settings.about_vision}
              </p>
            </div>
          </Reveal>

          <Reveal delayMs={120}>
            <div className="h-full rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-6 shadow-xs transition-[transform,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#1D4F91]/60 sm:p-7">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#102B52] text-[#D9A441]">
                <Target className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-heading text-xl font-bold text-[#1E2A3A]">
                Our Mission
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#2B384A] sm:text-base">
                {settings.about_mission}
              </p>
            </div>
          </Reveal>
        </section>

        {/* Principal's Message with Portrait Slot */}
        <Reveal>
          <section className="rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-6 shadow-xs sm:p-8">
          <div className="grid gap-8 md:grid-cols-12 md:items-start">
            <div className="md:col-span-4">
              <div className="flex aspect-4/5 items-center justify-center overflow-hidden rounded-xl border border-[#B3AA96] bg-[#C9D3E0]">
                {isSafeLinkUrl(settings.principal_photo_url) ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={settings.principal_photo_url}
                    alt="Principal of Sigma Public School, Khordha"
                    width={400}
                    height={500}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="p-6 text-center">
                    <UserCheck
                      className="mx-auto h-12 w-12 text-[#102B52]/60"
                      aria-hidden="true"
                    />
                    <p className="mt-2 text-xs text-[#2B384A]">
                      Office of the Principal
                    </p>
                  </div>
                )}
              </div>
              <div className="mt-4">
                <p className="font-heading text-base font-bold text-[#1E2A3A]">
                  {principalDisplayName}
                </p>
                <p className="text-xs text-[#2B384A]">
                  Principal • {principalDisplayQual}
                </p>
              </div>
            </div>

            <div className="md:col-span-8">
              <p className="text-xs font-semibold text-[#1D4F91]">
                Leadership Message
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold text-[#1E2A3A]">
                Principal&apos;s Message
              </h2>
              <p className="mt-4 max-w-prose whitespace-pre-line text-sm leading-relaxed text-[#2B384A] sm:text-base">
                {settings.principal_message}
              </p>
            </div>
          </div>
        </section>
        </Reveal>

        {/* Philosophy, Management & Methodology */}
        <section className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-[#DDD7CA] bg-[#D4CCB9] p-6">
            <Compass className="h-5 w-5 text-[#1D4F91]" aria-hidden="true" />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#1E2A3A]">
              Educational Philosophy
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#2B384A]">
              {settings.about_philosophy}
            </p>
          </div>

          <div className="rounded-2xl border border-[#DDD7CA] bg-[#D4CCB9] p-6">
            <HeartHandshake
              className="h-5 w-5 text-[#1D4F91]"
              aria-hidden="true"
            />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#1E2A3A]">
              Management &amp; Governance
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#2B384A]">
              {settings.about_management}
            </p>
          </div>

          <div className="rounded-2xl border border-[#DDD7CA] bg-[#D4CCB9] p-6">
            <BookOpenCheck
              className="h-5 w-5 text-[#1D4F91]"
              aria-hidden="true"
            />
            <h2 className="mt-3 font-heading text-lg font-bold text-[#1E2A3A]">
              Teaching Methodology
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#2B384A]">
              {settings.about_methodology}
            </p>
          </div>
        </section>

        {/* CTA */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#102B52] p-6 text-white sm:p-7">
          <div>
            <h2 className="font-heading text-lg font-bold">
              Explore Our Academic Programme (Pre-Nursery to Class X)
            </h2>
            <p className="mt-1 text-sm text-slate-200">
              Review stage-wise curriculum, school timings, and admission
              details.
            </p>
          </div>
          <Link
            href="/academics"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D9A441] px-5 py-2.5 text-sm font-bold text-[#102B52] transition-colors hover:bg-[#e5b354]"
          >
            <span>View Academics</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
