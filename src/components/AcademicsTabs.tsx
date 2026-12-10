"use client";

import {
  BookOpen,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Layers,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const STAGES = [
  {
    id: "foundational",
    label: "Foundational (Pre-Nursery – UKG)",
    name: "Foundational Stage",
    classes: "Pre-Nursery, Nursery, LKG & UKG",
    icon: Sparkles,
    focus:
      "Joyful, activity-based early childhood education focusing on language readiness, pre-numeracy, fine motor skills, music, and social habits.",
    subjects: [
      "English Readiness & Phonics",
      "Early Numeracy",
      "Environmental Awareness",
      "Art, Craft, Rhymes & Storytelling",
      "Motor & Play Activities",
    ],
    rhythm: {
      day: "Morning assembly & rhymes, TLM play-way learning blocks, sensory/art activities, snack & outdoor play, and storytelling.",
      assessment:
        "Continuous observation-based milestones, activity portfolios, and regular parent-teacher interactions.",
    },
  },
  {
    id: "preparatory",
    label: "Preparatory (Classes I – V)",
    name: "Preparatory Stage",
    classes: "Classes I to V",
    icon: BookOpen,
    focus:
      "Strong foundational literacy and numeracy, NCERT-aligned conceptual discovery, and structured study habits.",
    subjects: [
      "English",
      "Hindi / Odia",
      "Mathematics",
      "Environmental Studies (EVS)",
      "Computer Basics & General Knowledge",
      "Art Education & Physical Education",
    ],
    rhythm: {
      day: "Morning assembly & yoga values, core literacy & numeracy periods, Smart Class modules, Computer Basics, and games/art.",
      assessment:
        "Weekly & monthly classwork reviews, periodic unit checks, and monthly PTMs with evaluated answer sheets.",
    },
  },
  {
    id: "middle",
    label: "Middle (Classes VI – VIII)",
    name: "Middle Stage",
    classes: "Classes VI to VIII",
    icon: Layers,
    focus:
      "Subject-specific depth, scientific inquiry, analytical writing, and project-based learning.",
    subjects: [
      "English",
      "Hindi / Odia / Sanskrit",
      "Mathematics",
      "Science (Physics, Chemistry, Biology)",
      "Social Science (History, Geography, Civics)",
      "Computer Science & Co-Scholastics",
    ],
    rhythm: {
      day: "Morning assembly, subject periods across Languages, Maths, Science & Social Science, Science/Computer lab practicals, and library/sports.",
      assessment:
        "Periodic tests, lab & project work, term-end examinations, and monthly PTMs sharing evaluated answer scripts.",
    },
  },
  {
    id: "secondary",
    label: "Secondary (Classes IX – X)",
    name: "Secondary Stage",
    classes: "Classes IX & X",
    icon: GraduationCap,
    focus:
      "Rigorous conceptual mastery, regular laboratory practicals, periodic assessments, and structured Class X Board readiness.",
    subjects: [
      "English Language & Literature",
      "Second Language (Hindi / Odia / Sanskrit)",
      "Mathematics",
      "Science (with Practicals)",
      "Social Science",
      "Information Technology / Skill Subject (as applicable)",
    ],
    rhythm: {
      day: "Morning assembly, focused NCERT subject sessions, Physics/Chemistry/Biology & IT practicals, and structured doubt-clearing.",
      assessment:
        "Regular periodic assessments, practical evaluations, pre-board practice papers, and monthly PTMs with detailed answer-sheet review.",
    },
  },
];

export function AcademicsTabs() {
  return (
    <Tabs defaultValue="foundational">
      <TabsList
        aria-label="Academic Stages"
        className="grid w-full grid-cols-2 gap-2 whitespace-normal sm:inline-flex sm:w-auto sm:flex-wrap sm:whitespace-nowrap"
      >
        {STAGES.map((stage) => (
          <TabsTrigger
            key={stage.id}
            value={stage.id}
            className="sps-btn h-auto min-h-[48px] w-full whitespace-normal px-2.5 py-2 text-center text-xs leading-snug transition-[transform,background-color,color,box-shadow] duration-200 sm:w-auto sm:whitespace-nowrap sm:px-4 sm:text-sm"
          >
            {stage.label}
          </TabsTrigger>
        ))}
      </TabsList>

      {STAGES.map((stage) => {
        const Icon = stage.icon;
        return (
          <TabsContent key={stage.id} value={stage.id}>
            <Card className="p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#B3AA96] pb-5">
                <div>
                  <Badge variant="gold">{stage.classes}</Badge>
                  <h2 className="mt-2 font-heading text-2xl font-bold text-[#102B52]">
                    {stage.name}
                  </h2>
                </div>
                <div className="inline-flex size-12 items-center justify-center rounded-xl bg-[#102B52] text-[#D9A441]">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
              </div>

              <p className="mt-4 max-w-prose text-sm leading-relaxed text-[#2B384A] sm:text-base">
                {stage.focus}
              </p>

              <div className="mt-6">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B384A]">
                  Core Subjects &amp; Learning Areas
                </h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {stage.subjects.map((sub) => (
                    <li
                      key={sub}
                      className="rounded-xl border border-[#DDD7CA] bg-[#D4CCB9] px-3.5 py-1.5 text-xs font-semibold text-[#102B52]"
                    >
                      {sub}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 border-t border-[#DBD5C9] pt-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B384A]">
                  Typical School Day &amp; Assessment Rhythm
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] p-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#102B52]">
                      <Clock
                        className="h-4 w-4 text-[#9A6E1B]"
                        aria-hidden="true"
                      />
                      <span>Typical School Day</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#2B384A]">
                      {stage.rhythm.day}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#DBD5C9] bg-[#FAF8F4] p-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#102B52]">
                      <ClipboardCheck
                        className="h-4 w-4 text-[#9A6E1B]"
                        aria-hidden="true"
                      />
                      <span>Assessment Rhythm</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#2B384A]">
                      {stage.rhythm.assessment}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
