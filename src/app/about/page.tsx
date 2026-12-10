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
import { SchoolCrest3D } from "@/components/SchoolCrest3D";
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

      {/* Band 1: School History (Warm Ivory #EFECE4) */}
      <section className="border-b border-[#B3AA96] bg-[#EFECE4] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 shadow-xs sm:p-8">
              <div className="grid gap-8 md:grid-cols-12 md:items-center">
                <div className="min-w-0 md:col-span-8">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4F91]">
                    <History className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Our Heritage (Est. 1994)</span>
                  </div>
                  <h2 className="mt-2 font-heading text-2xl font-bold text-[#1E2A3A]">
                    School History
                  </h2>
                  <p className="mt-3 max-w-prose break-words text-sm leading-relaxed text-[#2B384A] sm:text-base">
                    {settings.about_history}
                  </p>
                </div>

                <div className="flex min-w-0 justify-center overflow-hidden py-1 md:col-span-4 md:justify-center md:pr-6">
                  <SchoolCrest3D
                    logoUrl={settings.logo_url || "/school-assets/logo.jpg"}
                    schoolName={settings.school_name}
                    establishedYear={settings.established_year}
                  />
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Band 2: Vision & Mission (Cool Slate-Tint #C9D3E0) */}
      <section className="border-b border-[#B3AA96] bg-[#C9D3E0] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2">
            <Reveal delayMs={0}>
              <div className="sps-hover-lift h-full rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 shadow-xs transition-[transform,border-color] duration-200 ease-[var(--ease-out)] hover:border-[#1D4F91]/60 sm:p-7">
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
              <div className="sps-hover-lift h-full rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 shadow-xs transition-[transform,border-color] duration-200 ease-[var(--ease-out)] hover:border-[#1D4F91]/60 sm:p-7">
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
          </div>
        </div>
      </section>

      {/* Band 3: Principal's Message (Warm Sandstone #D5CDBE) */}
      <section className="border-b border-[#B3AA96] bg-[#D5CDBE] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 shadow-xs sm:p-8">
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

                <div className="min-w-0 md:col-span-8">
                  <p className="text-xs font-semibold text-[#1D4F91]">
                    Leadership Message
                  </p>
                  <h2 className="mt-1 font-heading text-2xl font-bold text-[#1E2A3A]">
                    Principal&apos;s Message
                  </h2>
                  <p className="mt-4 max-w-prose break-words whitespace-pre-line text-sm leading-relaxed text-[#2B384A] sm:text-base">
                    {settings.principal_message}
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Band 4: Philosophy, Management & Methodology (Warm Ivory #EFECE4) */}
      <section className="border-b border-[#B3AA96] bg-[#EFECE4] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 shadow-xs">
              <Compass className="h-5 w-5 text-[#1D4F91]" aria-hidden="true" />
              <h2 className="mt-3 font-heading text-lg font-bold text-[#1E2A3A]">
                Educational Philosophy
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#2B384A]">
                {settings.about_philosophy}
              </p>
            </div>

            <div className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 shadow-xs">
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

            <div className="rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 shadow-xs">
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
          </div>
        </div>
      </section>

      {/* Band 5: Academics CTA (Slate-Navy #16345E) */}
      <section className="border-b border-[#D9A441]/30 bg-[#16345E] py-12 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div>
            <h2 className="font-heading text-xl font-bold">
              Explore Our Academic Programme (Pre-Nursery to Class X)
            </h2>
            <p className="mt-1 text-sm text-slate-200">
              Review stage-wise curriculum, school timings, and admission
              details.
            </p>
          </div>
          <Link
            href="/academics"
            className="sps-btn sps-btn-primary group inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D9A441] px-5 py-2.5 text-sm font-bold text-[#102B52] hover:bg-[#e5b354]"
          >
            <span>View Academics</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
