import type { Metadata } from "next";
import {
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

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {ACTIVITY_AREAS.map((area, idx) => {
            const Icon = area.icon;
            return (
              <Reveal key={area.title} delayMs={(idx % 3) * 100}>
                <div className="h-full rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-6 shadow-xs transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#1D4F91]/60 hover:shadow-sm">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#D4CCB9] text-[#102B52]">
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
    </div>
  );
}
