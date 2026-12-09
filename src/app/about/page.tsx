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
    <div className="bg-[#f5f5f7]">
      <PageBanner
        title={`About ${settings.school_name}`}
        breadcrumb="About Us"
        subtitle={`Est. ${settings.established_year} in Khordha, Odisha — three decades of commitment to foundational learning, conceptual clarity, and character development from Pre-Nursery to Class X.`}
      />

      {/* Band 1: School History (Warm Ivory #ffffff) */}
      <section className="border-b border-[#dcdde3] bg-[#ffffff] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="rounded-2xl border border-[#dcdde3] bg-[#ffffff] p-6 shadow-xs sm:p-8">
              <div className="grid gap-8 md:grid-cols-12 md:items-center">
                <div className="md:col-span-8">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#c93418]">
                    <History className="h-4 w-4" aria-hidden="true" />
                    <span>Our Heritage (Est. 1994)</span>
                  </div>
                  <h2 className="mt-2 font-heading text-2xl font-bold text-[#1e2130]">
                    School History
                  </h2>
                  <p className="mt-3 max-w-prose text-sm leading-relaxed text-[#5e606b] sm:text-base">
                    {settings.about_history}
                  </p>
                </div>

                <div className="flex justify-center md:col-span-4 md:justify-center md:pr-6">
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

      {/* Band 2: Vision & Mission (Cool Slate-Tint #dde8ea) */}
      <section className="border-b border-[#dcdde3] bg-[#dde8ea] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2">
            <Reveal delayMs={0}>
              <div className="h-full rounded-2xl border border-[#dcdde3] bg-[#ffffff] p-6 shadow-xs transition-[transform,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#c93418]/60 sm:p-7">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#2a2137] text-[#f29a1f]">
                  <Eye className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-heading text-xl font-bold text-[#1e2130]">
                  Our Vision
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#5e606b] sm:text-base">
                  {settings.about_vision}
                </p>
              </div>
            </Reveal>

            <Reveal delayMs={120}>
              <div className="h-full rounded-2xl border border-[#dcdde3] bg-[#ffffff] p-6 shadow-xs transition-[transform,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#c93418]/60 sm:p-7">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#2a2137] text-[#f29a1f]">
                  <Target className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-heading text-xl font-bold text-[#1e2130]">
                  Our Mission
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#5e606b] sm:text-base">
                  {settings.about_mission}
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Band 3: Principal's Message (Warm Sandstone #f5f5f7) */}
      <section className="border-b border-[#dcdde3] bg-[#f5f5f7] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="rounded-2xl border border-[#dcdde3] bg-[#ffffff] p-6 shadow-xs sm:p-8">
              <div className="grid gap-8 md:grid-cols-12 md:items-start">
                <div className="md:col-span-4">
                  <div className="flex aspect-4/5 items-center justify-center overflow-hidden rounded-xl border border-[#dcdde3] bg-[#dde8ea]">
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
                          className="mx-auto h-12 w-12 text-[#2a2137]/60"
                          aria-hidden="true"
                        />
                        <p className="mt-2 text-xs text-[#5e606b]">
                          Office of the Principal
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="mt-4">
                    <p className="font-heading text-base font-bold text-[#1e2130]">
                      {principalDisplayName}
                    </p>
                    <p className="text-xs text-[#5e606b]">
                      Principal • {principalDisplayQual}
                    </p>
                  </div>
                </div>

                <div className="md:col-span-8">
                  <p className="text-xs font-semibold text-[#c93418]">
                    Leadership Message
                  </p>
                  <h2 className="mt-1 font-heading text-2xl font-bold text-[#1e2130]">
                    Principal&apos;s Message
                  </h2>
                  <p className="mt-4 max-w-prose whitespace-pre-line text-sm leading-relaxed text-[#5e606b] sm:text-base">
                    {settings.principal_message}
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Band 4: Philosophy, Management & Methodology (Warm Ivory #ffffff) */}
      <section className="border-b border-[#dcdde3] bg-[#ffffff] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-[#dcdde3] bg-[#ffffff] p-6 shadow-xs">
              <Compass className="h-5 w-5 text-[#c93418]" aria-hidden="true" />
              <h2 className="mt-3 font-heading text-lg font-bold text-[#1e2130]">
                Educational Philosophy
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5e606b]">
                {settings.about_philosophy}
              </p>
            </div>

            <div className="rounded-2xl border border-[#dcdde3] bg-[#ffffff] p-6 shadow-xs">
              <HeartHandshake
                className="h-5 w-5 text-[#c93418]"
                aria-hidden="true"
              />
              <h2 className="mt-3 font-heading text-lg font-bold text-[#1e2130]">
                Management &amp; Governance
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5e606b]">
                {settings.about_management}
              </p>
            </div>

            <div className="rounded-2xl border border-[#dcdde3] bg-[#ffffff] p-6 shadow-xs">
              <BookOpenCheck
                className="h-5 w-5 text-[#c93418]"
                aria-hidden="true"
              />
              <h2 className="mt-3 font-heading text-lg font-bold text-[#1e2130]">
                Teaching Methodology
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5e606b]">
                {settings.about_methodology}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Band 5: Academics CTA (Slate-Navy #4a3a5f) */}
      <section className="border-b border-[#f29a1f]/30 bg-[#4a3a5f] py-12 text-white">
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
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#f29a1f] px-5 py-2.5 text-sm font-bold text-[#2a2137] transition-colors hover:bg-[#e5b354] active:scale-[0.98]"
          >
            <span>View Academics</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
