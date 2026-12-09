"use client";

import { BookOpen, GraduationCap, Layers, Sparkles } from "lucide-react";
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
  },
  {
    id: "middle",
    label: "Middle (Classes VI – VIII)",
    name: "Middle Stage",
    classes: "Classes VI to VIII",
    icon: Layers,
    focus:
      "Subject-specific conceptual depth, scientific inquiry, analytical writing, and project-based learning.",
    subjects: [
      "English",
      "Hindi / Odia / Sanskrit",
      "Mathematics",
      "Science (Physics, Chemistry, Biology)",
      "Social Science (History, Geography, Civics)",
      "Computer Science & Co-Scholastics",
    ],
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
  },
];

export function AcademicsTabs() {
  return (
    <Tabs defaultValue="foundational">
      <TabsList aria-label="Academic Stages">
        {STAGES.map((stage) => (
          <TabsTrigger key={stage.id} value={stage.id}>
            {stage.label}
          </TabsTrigger>
        ))}
      </TabsList>

      {STAGES.map((stage) => {
        const Icon = stage.icon;
        return (
          <TabsContent key={stage.id} value={stage.id}>
            <Card className="p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#CBBFA4] pb-5">
                <div>
                  <Badge variant="gold">{stage.classes}</Badge>
                  <h2 className="mt-2 font-heading text-2xl font-bold text-[#2a2137]">
                    {stage.name}
                  </h2>
                </div>
                <div className="inline-flex size-12 items-center justify-center rounded-xl bg-[#2a2137] text-[#f29a1f]">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
              </div>

              <p className="mt-4 max-w-prose text-sm leading-relaxed text-[#5e606b] sm:text-base">
                {stage.focus}
              </p>

              <div className="mt-6">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5e606b]">
                  Core Subjects &amp; Learning Areas
                </h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {stage.subjects.map((sub) => (
                    <li
                      key={sub}
                      className="rounded-xl border border-[#CBBFA4] bg-[#E2EEF9] px-3.5 py-1.5 text-xs font-semibold text-[#2a2137]"
                    >
                      {sub}
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
