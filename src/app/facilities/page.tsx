import type { Metadata } from "next";
import {
  BookOpen,
  Building2,
  Droplets,
  Flame,
  HeartPulse,
  Laptop,
  Microscope,
  ShieldCheck,
  Trophy,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Infrastructure & Facilities",
  description:
    "Explore classrooms, laboratories, library, sports & playground, and campus safety facilities at Sigma Public School, Khordha.",
};

const FACILITY_SECTIONS = [
  {
    title: "Age-Appropriate Classrooms",
    icon: Building2,
    description:
      "Spacious, well-ventilated, and naturally lit classrooms tailored for Foundational (Pre-Nursery–UKG), Preparatory, Middle, and Secondary students.",
    points: [
      "Ergonomic seating suited to each age group",
      "Clean, distraction-free learning environment",
      "Display boards for student work and visual aids",
    ],
  },
  {
    title: "Science, Mathematics & Computer Labs",
    icon: Microscope,
    description:
      "Dedicated practical laboratories for middle and secondary learners to explore scientific principles, mathematical models, and computing skills.",
    points: [
      "Composite Science Lab for Physics, Chemistry & Biology practicals",
      "Computer Lab for digital literacy and IT curriculum",
      "Mathematics activity kits for conceptual learning",
    ],
  },
  {
    title: "School Library & Reading Room",
    icon: BookOpen,
    description:
      "A calm reading space stocked with age-appropriate storybooks, reference encyclopaedias, periodicals, and academic resources for Classes I–X.",
    points: [
      "Curated reading levels from foundational to secondary",
      "Reference section for project work and Olympiad prep",
      "Guided library periods to foster reading habits",
    ],
  },
  {
    title: "Sports & Outdoor Playground",
    icon: Trophy,
    description:
      "Dedicated outdoor play area and physical education equipment supporting teamwork, fitness, and active recreation.",
    points: [
      "Age-appropriate play zone for Pre-Nursery to UKG",
      "Outdoor games and athletics for Classes I–X",
      "Regular PT and yoga sessions",
    ],
  },
];

const SAFETY_FEATURES = [
  {
    title: "CCTV Surveillance",
    detail: "Monitored campus entry, corridors, and common areas.",
    icon: ShieldCheck,
  },
  {
    title: "Fire Safety Compliance",
    detail: "Fire extinguishers and safety protocols maintained on campus.",
    icon: Flame,
  },
  {
    title: "Medical & First-Aid Room",
    detail: "Equipped first-aid station for prompt student care.",
    icon: HeartPulse,
  },
  {
    title: "Clean Drinking Water & Sanitation",
    detail: "Filtered drinking water and separate, hygienic washrooms.",
    icon: Droplets,
  },
  {
    title: "Computer & Digital Support",
    detail: "Structured computer lab access under faculty supervision.",
    icon: Laptop,
  },
];

export default function FacilitiesPage() {
  return (
    <div className="bg-white">
      <section className="bg-[#102B52] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#D9A441]">
            Campus Infrastructure
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">
            Infrastructure &amp; Facilities
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
            Thoughtfully maintained learning spaces, laboratories, library,
            playgrounds, and safety systems supporting students from Pre-Nursery
            to Class X.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-14 sm:px-6 lg:px-8">
        <section className="grid gap-6 md:grid-cols-2">
          {FACILITY_SECTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#102B52] text-[#D9A441]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-heading text-xl font-bold text-[#102B52]">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
                  {item.points.map((point) => (
                    <li key={point} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D9A441]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>

        <section className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8">
          <h2 className="font-heading text-2xl font-bold text-[#102B52]">
            Campus Safety &amp; Student Well-being
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Student safety and hygiene are foundational priorities across every
            part of the school day.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {SAFETY_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <Icon className="h-5 w-5 text-[#1D4F91]" />
                  <h3 className="mt-3 font-heading text-sm font-bold text-[#102B52]">
                    {feat.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {feat.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
