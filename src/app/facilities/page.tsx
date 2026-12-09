import type { Metadata } from "next";
import {
  BookOpen,
  Building2,
  Bus,
  Droplets,
  Flame,
  HeartPulse,
  Laptop,
  Microscope,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { PageBanner } from "@/components/PageBanner";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = {
  title: "Infrastructure & Facilities",
  description:
    "Explore smart classrooms, laboratories, library, school transport, sports & playground, and campus safety facilities at Sigma Public School, Khordha.",
};

const ILLUSTRATED_FACILITIES = [
  {
    title: "Smart Classes & Age-Appropriate Classrooms",
    icon: Building2,
    image: "/images/facility-classroom.jpg",
    alt: "Bright and spacious classroom",
    description:
      "Spacious, well-ventilated, and naturally lit classrooms equipped with Smart Class support for Foundational (Pre-Nursery–UKG), Preparatory, Middle, and Secondary students.",
    points: [
      "Smart Class audio-visual learning support for concept clarity",
      "Ergonomic seating suited to each age group",
      "Clean, distraction-free learning environment with student work displays",
    ],
  },
  {
    title: "Science, Mathematics & Computer Labs",
    icon: Microscope,
    image: "/images/facility-lab.jpg",
    alt: "Science and computer laboratory",
    description:
      "Dedicated practical laboratories for middle and secondary learners to explore scientific principles, mathematical models, and computing skills.",
    points: [
      "Composite Science Lab for Physics, Chemistry & Biology practicals",
      "Computer Lab for Class I upwards with digital literacy curriculum",
      "Mathematics activity kits for conceptual learning",
    ],
  },
  {
    title: "School Library & Reading Room",
    icon: BookOpen,
    image: "/images/facility-library.jpg",
    alt: "School library and reading room",
    description:
      "A calm reading space stocked with age-appropriate storybooks, reference encyclopaedias, periodicals, and media resources for Classes I–X.",
    points: [
      "Curated reading levels from foundational to secondary",
      "Reference section for project work and Olympiad prep",
      "Guided library periods to foster reading habits",
    ],
  },
];

const CAMPUS_SERVICE_FACILITIES = [
  {
    title: "Smart Classes & Digital Learning",
    icon: Laptop,
    description:
      "Interactive audio-visual Smart Classes that simplify concepts, build visual understanding, and support joyful NCERT/CBSE learning.",
    points: [
      "Audio-visual modules supporting Science, Mathematics, English & Social Science",
      "Concept reinforcement alongside Teaching Learning Materials (TLM)",
      "Engaging classroom demonstrations from Foundational to Secondary classes",
    ],
  },
  {
    title: "School Transport (Bus & Van)",
    icon: Bus,
    description:
      "Safe, dependable school bus and van transport connecting Khordha and nearby routes so students commute comfortably to and from campus.",
    points: [
      "Trained and experienced drivers familiar with designated school routes",
      "Dedicated transport helpers assisting students during boarding and de-boarding",
      "Escorting teachers accompanying students to ensure discipline and safety",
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
      "Regular PT, morning assembly drill, and weekly yoga sessions",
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
    <div className="bg-[#EFE3C8]">
      <PageBanner
        title="Infrastructure & Facilities"
        breadcrumb="Facilities"
        subtitle="Thoughtfully maintained learning spaces, laboratories, library, playgrounds, and safety systems supporting students from Pre-Nursery to Class X."
      />

      {/* Band 1: Illustrated Academic Facilities (Warm Ivory #F5ECD7) */}
      <section className="border-b border-[#CBBFA4] bg-[#F5ECD7] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            {ILLUSTRATED_FACILITIES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.title} delayMs={idx * 110}>
                  <div className="h-full overflow-hidden rounded-2xl border border-[#CBBFA4] bg-[#F5ECD7] shadow-xs transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#c93418]/60 hover:shadow-md">
                  <div className="relative aspect-16/9 overflow-hidden bg-[#E2EEF9]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt={item.alt}
                      width={800}
                      height={450}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-2 left-2 rounded-md bg-[#2a2137]/85 px-2 py-0.5 text-[10px] font-medium text-white">
                      Illustrative View
                    </span>
                  </div>
                  <div className="p-6">
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#2a2137] text-[#f29a1f]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2 className="mt-4 font-heading text-xl font-bold text-[#1e2130]">
                      {item.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#5e606b]">
                      {item.description}
                    </p>
                    <ul className="mt-4 space-y-2 border-t border-[#CBBFA4] pt-4 text-sm text-[#5e606b]">
                      {item.points.map((point) => (
                        <li key={point} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#f29a1f]"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 2: Campus Service Facilities (Warm Sandstone #EFE3C8) */}
      <section className="border-b border-[#CBBFA4] bg-[#EFE3C8] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {CAMPUS_SERVICE_FACILITIES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.title} delayMs={idx * 110}>
                  <div className="h-full overflow-hidden rounded-2xl border border-[#CBBFA4] bg-[#F5ECD7] p-6 shadow-xs transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#c93418]/60 hover:shadow-md">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#2a2137] text-[#f29a1f]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 font-heading text-xl font-bold text-[#1e2130]">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#5e606b]">
                    {item.description}
                  </p>
                  <ul className="mt-4 space-y-2 border-t border-[#CBBFA4] pt-4 text-sm text-[#5e606b]">
                    {item.points.map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#f29a1f]"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 3: Campus Safety & Student Well-being (Cool Slate-Tint #CFE2F3) */}
      <section className="bg-[#CFE2F3] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-2xl font-bold text-[#1e2130]">
            Campus Safety &amp; Student Well-being
          </h2>
          <p className="mt-2 text-sm text-[#5e606b]">
            Student safety and hygiene are foundational priorities across every
            part of the school day.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {SAFETY_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-xl border border-[#CBBFA4] bg-[#F5ECD7] p-4 shadow-xs"
                >
                  <Icon className="h-5 w-5 text-[#c93418]" aria-hidden="true" />
                  <h3 className="mt-3 font-heading text-sm font-bold text-[#1e2130]">
                    {feat.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#5e606b]">
                    {feat.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
