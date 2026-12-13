import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarHeart,
  FlaskConical,
  Music,
  Palette,
  Sparkles,
  Trophy,
} from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = {
  title: "Activities & Co-Curriculars",
  description:
    "Clubs, sports, arts, music, science & literary activities, and annual celebrations at Sigma Public School, Khordha.",
};

const ACTIVITY_AREAS = [
  {
    title: "Student Clubs",
    icon: Sparkles,
    description:
      "Eco Club, Science & Discovery Club, Literary & Debate Club, and Quiz Circles that encourage teamwork and leadership.",
  },
  {
    title: "Sports & Athletics",
    icon: Trophy,
    description:
      "Track events, team games, indoor chess/carrom, and morning physical training promoting sportsmanship and fitness.",
  },
  {
    title: "Arts, Craft & Music",
    icon: Palette,
    description:
      "Drawing, painting, clay modelling, vocal music, and cultural performances nurturing creative expression.",
  },
  {
    title: "Science & Literary Activities",
    icon: FlaskConical,
    description:
      "Science exhibitions, elocution, essay writing, storytelling, and recitation competitions across grade levels.",
  },
  {
    title: "Performing Arts & Assemblies",
    icon: Music,
    description:
      "Morning assemblies, thematic presentations, and stage confidence building from Foundational to Secondary classes.",
  },
  {
    title: "Annual Celebrations",
    icon: CalendarHeart,
    description:
      "Independence Day, Republic Day, Teachers' Day, Children's Day, Annual Sports Meet, and Annual Cultural Function.",
  },
];

export default function ActivitiesPage() {
  return (
    <div className="bg-[#D5CDBE]">
      <PageBanner
        title="Activities & Co-Curriculars"
        breadcrumb="Activities"
        subtitle="Balanced co-curricular programmes that build confidence, creativity, teamwork, and leadership alongside academics from Pre-Nursery to Class X."
      />

      {/* Band 1: Co-Curricular Activity Areas (Warm Ivory #EFECE4) */}
      <section className="border-b border-[#B3AA96] bg-[#EFECE4] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {ACTIVITY_AREAS.map((area, idx) => {
              const Icon = area.icon;
              return (
                <Reveal key={area.title} delayMs={(idx % 3) * 100}>
                  <div className="h-full rounded-2xl border border-[#DBD5C9] bg-[#FAF8F4] p-6 shadow-xs transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#1D4F91]/60 hover:shadow-sm">
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#102B52] text-[#D9A441]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2 className="mt-4 font-heading text-lg font-bold text-[#1E2A3A]">
                      {area.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#2B384A]">
                      {area.description}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 2: Campus Life & Gallery/Admissions CTA (Slate-Navy #16345E) */}
      <section className="border-b border-[#D9A441]/30 bg-[#16345E] py-12 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div>
            <h2 className="font-heading text-xl font-bold">
              See Campus Life &amp; Student Events in Action
            </h2>
            <p className="mt-1 text-sm text-slate-200">
              Browse school event photographs or schedule a campus visit in
              Khordha.
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
            <Link
              href="/gallery"
              className="sps-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/30 bg-[#102B52] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4F91] sm:w-auto"
            >
              <span>Photo Gallery</span>
            </Link>
            <Link
              href="/admissions"
              className="sps-btn sps-btn-primary group inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#D9A441] px-5 py-2.5 text-sm font-bold text-[#102B52] hover:bg-[#e5b354] sm:w-auto"
            >
              <span>Enquire Now</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
