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
    <div className="bg-[#EFE3C8]">
      <PageBanner
        title="Activities & Co-Curriculars"
        breadcrumb="Activities"
        subtitle="Balanced co-curricular programmes that build confidence, creativity, teamwork, and leadership alongside academics from Pre-Nursery to Class X."
      />

      {/* Band 1: Co-Curricular Activity Areas (Warm Ivory #F5ECD7) */}
      <section className="border-b border-[#CBBFA4] bg-[#F5ECD7] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {ACTIVITY_AREAS.map((area, idx) => {
              const Icon = area.icon;
              return (
                <Reveal key={area.title} delayMs={(idx % 3) * 100}>
                  <div className="h-full rounded-2xl border border-[#CBBFA4] bg-[#F5ECD7] p-6 shadow-xs transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#c93418]/60 hover:shadow-sm">
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#2a2137] text-[#f29a1f]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2 className="mt-4 font-heading text-lg font-bold text-[#1e2130]">
                      {area.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#5e606b]">
                      {area.description}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 2: Campus Life & Gallery/Admissions CTA (Slate-Navy #4a3a5f) */}
      <section className="border-b border-[#f29a1f]/30 bg-[#4a3a5f] py-12 text-white">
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
          <div className="flex flex-wrap gap-3">
            <Link
              href="/gallery"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/30 bg-[#2a2137] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#c93418]"
            >
              <span>Photo Gallery</span>
            </Link>
            <Link
              href="/admissions"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#f29a1f] px-5 py-2.5 text-sm font-bold text-[#2a2137] transition-colors hover:bg-[#e5b354] active:scale-[0.98]"
            >
              <span>Enquire Now</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
