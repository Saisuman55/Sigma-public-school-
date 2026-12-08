import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  Compass,
  Droplets,
  ExternalLink,
  FileCheck2,
  Flame,
  GraduationCap,
  HeartPulse,
  Layers,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  getDisclosureInfo,
  getPublishedGallery,
  getPublishedNotices,
  getSchoolSettings,
} from "@/lib/data";

export const dynamic = "force-dynamic";

const NEP_STAGES = [
  {
    stage: "Foundational Stage",
    classes: "Pre-Nursery – UKG",
    summary:
      "Play-way discovery, phonics, early numeracy, storytelling, and joyful socialisation in a warm, child-safe environment.",
    icon: Sparkles,
  },
  {
    stage: "Preparatory Stage",
    classes: "Classes I – V",
    summary:
      "Strong foundational literacy, bilingual communication, mathematical reasoning, EVS, and creative expression.",
    icon: BookOpen,
  },
  {
    stage: "Middle Stage",
    classes: "Classes VI – VIII",
    summary:
      "Subject-specific depth in Science, Mathematics, Social Science, Computer Education, and project-based inquiry.",
    icon: Layers,
  },
  {
    stage: "Secondary Stage",
    classes: "Classes IX – X",
    summary:
      "Conceptual mastery, laboratory practicals, analytical problem-solving, and structured Class X Board readiness.",
    icon: GraduationCap,
  },
];

const FACILITY_PILLARS = [
  {
    title: "Ventilated Classrooms",
    desc: "Age-appropriate, sunlit rooms designed for focused learning from Pre-Nursery to Class X.",
    icon: Building2,
  },
  {
    title: "Science, Math & IT Labs",
    desc: "Practical laboratories enabling hands-on experiments and computing skills.",
    icon: Compass,
  },
  {
    title: "Library & Reading Room",
    desc: "Curated books, reference volumes, and periodicals building lifelong reading habits.",
    icon: BookOpen,
  },
  {
    title: "Playground & Sports",
    desc: "Dedicated outdoor recreation and physical education for fitness and teamwork.",
    icon: Award,
  },
];

const SAFETY_PILLARS = [
  { label: "CCTV-Monitored Campus", icon: ShieldCheck },
  { label: "Fire Safety Compliance", icon: Flame },
  { label: "Medical & First-Aid Room", icon: HeartPulse },
  { label: "Filtered Drinking Water", icon: Droplets },
  { label: "Verified Visitor Entry", icon: UserCheck },
];

export default async function HomePage() {
  const [settings, disclosure, notices, gallery] = await Promise.all([
    getSchoolSettings(),
    getDisclosureInfo(),
    getPublishedNotices(4),
    getPublishedGallery(4),
  ]);

  return (
    <div>
      {/* 1. Asymmetric Split Hero (Royal Navy #102B52) */}
      <section className="relative overflow-hidden bg-[#102B52] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(217,164,65,0.16),transparent_55%)]"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            {/* Left Column */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D9A441]/50 bg-[#D9A441]/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#F4D08A]">
                <Award className="h-3.5 w-3.5 text-[#D9A441]" aria-hidden="true" />
                <span>
                  EST. {settings.established_year} • KHORDHA, ODISHA
                </span>
              </div>

              <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.08]">
                Strong Academic Foundations &amp; Character from Pre-Nursery to
                Class X
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                {settings.school_name} in Khordha, Odisha provides structured,
                child-centred school education from{" "}
                <strong className="font-semibold text-white">
                  Pre-Nursery to Class X
                </strong>{" "}
                in a disciplined, caring, and transparent campus environment.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/admissions"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#D9A441] px-6 py-3 text-sm font-bold text-[#102B52] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#e5b354] active:scale-[0.98]"
                >
                  <span>Admission Enquiry</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/mandatory-public-disclosure"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white/20 active:scale-[0.98]"
                >
                  <FileCheck2
                    className="h-4 w-4 text-[#D9A441]"
                    aria-hidden="true"
                  />
                  <span>Mandatory Public Disclosure</span>
                </Link>
              </div>
            </div>

            {/* Right Column: School At-a-Glance Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-[#0C2242]/90 p-6 shadow-xl sm:p-7">
                <div className="flex items-center justify-between border-b border-white/15 pb-4">
                  <div>
                    <h2 className="font-heading text-lg font-bold text-white">
                      School At-a-Glance
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Four Academic Stages • Pre-Nursery to Class X
                    </p>
                  </div>
                  <div className="flex size-11 items-center justify-center rounded-xl border border-[#D9A441]/40 bg-[#102B52] text-[#D9A441]">
                    <GraduationCap className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>

                <ul className="mt-4 divide-y divide-white/10 text-sm">
                  {NEP_STAGES.map((item) => (
                    <li
                      key={item.stage}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <span className="font-heading font-semibold text-white">
                        {item.stage}
                      </span>
                      <span className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-semibold text-[#F4D08A]">
                        {item.classes}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4 text-xs">
                  <Link
                    href="/academics"
                    className="font-semibold text-[#F4D08A] transition-colors hover:text-white"
                  >
                    Curriculum &amp; Timings
                  </Link>
                  <Link
                    href="/mandatory-public-disclosure"
                    className="font-semibold text-slate-200 transition-colors hover:text-white"
                  >
                    CBSE Appendix-IX
                  </Link>
                  <Link
                    href="/admissions"
                    className="font-semibold text-slate-200 transition-colors hover:text-white"
                  >
                    Enquire Now
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Academic Journey Bento Grid (Pure White #FFFFFF) */}
      <section className="bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#102B52] sm:text-3xl">
                Academic Journey: Pre-Nursery to Class X
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
                A clear, age-appropriate learning progression tailored to every
                stage of school life.
              </p>
            </div>
            <Link
              href="/academics"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#1D4F91] transition-colors hover:text-[#102B52] hover:underline"
            >
              <span>Explore Academics</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {NEP_STAGES.map((stage) => {
              const Icon = stage.icon;
              return (
                <Card
                  key={stage.stage}
                  className="overflow-hidden transition-[transform,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#1D4F91]/50"
                >
                  <div className="h-1.5 w-full bg-[#D9A441]" aria-hidden="true" />
                  <div className="p-6">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex size-10 items-center justify-center rounded-xl bg-[#102B52]/5 text-[#102B52]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <Badge variant="gold">{stage.classes}</Badge>
                    </div>
                    <h3 className="mt-4 font-heading text-lg font-bold text-[#102B52]">
                      {stage.stage}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {stage.summary}
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Editorial Principal's Message & Live Notice Board (Soft Surface Grey #F8FAFC) */}
      <section className="border-y border-slate-200 bg-[#F8FAFC] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Principal's Message */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
              <div className="grid gap-6 sm:grid-cols-12 sm:items-start">
                <div className="sm:col-span-4">
                  <div className="flex aspect-4/5 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC]">
                    {settings.principal_photo_url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={settings.principal_photo_url}
                        alt={`Principal ${settings.principal_name}`}
                        width={320}
                        height={400}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="p-4 text-center">
                        <UserCheck
                          className="mx-auto h-10 w-10 text-slate-400"
                          aria-hidden="true"
                        />
                        <p className="mt-2 text-[11px] font-medium text-slate-600">
                          Principal Portrait (CMS)
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-8">
                  <h2 className="font-heading text-2xl font-bold text-[#102B52]">
                    From the Principal&apos;s Desk
                  </h2>
                  <blockquote className="mt-4 border-l-2 border-[#D9A441] pl-4 text-sm leading-relaxed text-slate-700 sm:text-base">
                    {settings.principal_message}
                  </blockquote>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
                <div>
                  <p className="font-heading text-sm font-bold text-[#102B52]">
                    {settings.principal_name}
                  </p>
                  <p className="text-xs text-slate-600">
                    Principal • {settings.principal_qualification}
                  </p>
                </div>
                <Link
                  href="/about"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#102B52] transition-colors hover:border-[#102B52]"
                >
                  <span>About Our School</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Live Notice Board & Events */}
            <Card className="p-6 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#9A6E1B]" aria-hidden="true" />
                  <h2 className="font-heading text-lg font-bold text-[#102B52]">
                    Notice Board &amp; Events
                  </h2>
                </div>
                <Link
                  href="/news"
                  className="text-xs font-semibold text-[#1D4F91] hover:underline"
                >
                  View All
                </Link>
              </div>

              <ul className="mt-4 flex flex-col gap-3">
                {notices.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={item.type === "EVENT" ? "navy" : "outline"}>
                        {item.type}
                      </Badge>
                      {item.is_urgent && (
                        <Badge variant="amber">Important</Badge>
                      )}
                      {item.event_date && (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                          <Calendar className="h-3 w-3" aria-hidden="true" />
                          {item.event_date}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-heading text-sm font-bold text-[#102B52]">
                      {item.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {item.summary}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      </section>

      {/* 4. Campus Facilities & Student Safety Band (Deep Royal Navy #102B52) */}
      <section className="bg-[#102B52] py-20 text-white lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-white/15 pb-8 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-2xl font-bold text-white sm:text-3xl">
                Campus Facilities &amp; Student Safety
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">
                Purposeful learning spaces paired with campus-wide safety and
                hygiene protocols.
              </p>
            </div>
            <Link
              href="/facilities"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#F4D08A] transition-colors hover:text-white"
            >
              <span>Explore All Facilities</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FACILITY_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/15 bg-white/5 p-6"
                >
                  <div className="inline-flex size-10 items-center justify-center rounded-xl bg-[#D9A441]/15 text-[#D9A441]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-heading text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 bg-[#0C2242] p-5">
            {SAFETY_PILLARS.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.label}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-100"
                >
                  <Icon className="h-4 w-4 text-[#D9A441]" aria-hidden="true" />
                  <span>{feat.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Transparent Compliance & Parent Trust Strip (Pure White #FFFFFF) */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-heading text-xl font-bold text-[#102B52] sm:text-2xl">
                  Transparent Governance &amp; Parent Documents
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Access CBSE Appendix-IX disclosures, fee structure, and
                  academic schedules directly.
                </p>
              </div>
              <Link
                href="/mandatory-public-disclosure"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#1D4F91]"
              >
                <FileCheck2 className="h-4 w-4 text-[#D9A441]" aria-hidden="true" />
                <span>Mandatory Public Disclosure</span>
              </Link>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                href="/mandatory-public-disclosure"
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-[#102B52] transition-colors hover:border-[#1D4F91]"
              >
                <span>CBSE Appendix-IX</span>
                <ArrowRight className="h-4 w-4 text-[#1D4F91]" aria-hidden="true" />
              </Link>

              {disclosure.academic_calendar_pdf_url ? (
                <a
                  href={disclosure.academic_calendar_pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-[#102B52] transition-colors hover:border-[#1D4F91]"
                >
                  <span>Annual Academic Calendar</span>
                  <ExternalLink className="h-4 w-4 text-[#1D4F91]" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  href="/academics"
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-[#102B52] transition-colors hover:border-[#1D4F91]"
                >
                  <span>Academic Calendar</span>
                  <ArrowRight className="h-4 w-4 text-[#1D4F91]" aria-hidden="true" />
                </Link>
              )}

              {disclosure.fee_structure_pdf_url ? (
                <a
                  href={disclosure.fee_structure_pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-[#102B52] transition-colors hover:border-[#1D4F91]"
                >
                  <span>Fee Structure PDF</span>
                  <ExternalLink className="h-4 w-4 text-[#1D4F91]" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  href="/mandatory-public-disclosure#section-c"
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-[#102B52] transition-colors hover:border-[#1D4F91]"
                >
                  <span>Fee Structure (Section C)</span>
                  <ArrowRight className="h-4 w-4 text-[#1D4F91]" aria-hidden="true" />
                </Link>
              )}

              <Link
                href="/admissions"
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-[#102B52] transition-colors hover:border-[#1D4F91]"
              >
                <span>Schedule Campus Visit</span>
                <ArrowRight className="h-4 w-4 text-[#1D4F91]" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Campus Gallery Preview */}
          {gallery.length > 0 && (
            <div className="mt-14">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl font-bold text-[#102B52]">
                  Campus Gallery
                </h2>
                <Link
                  href="/gallery"
                  className="text-xs font-semibold text-[#1D4F91] hover:underline"
                >
                  View All Photos
                </Link>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {gallery.map((photo) => (
                  <Link
                    key={photo.id}
                    href="/gallery"
                    className="group overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    <div className="aspect-4/3 overflow-hidden bg-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.image_url}
                        alt={photo.title}
                        width={480}
                        height={360}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                      />
                    </div>
                    <p className="truncate p-3 font-heading text-xs font-semibold text-[#102B52]">
                      {photo.title}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 6. Admission Enquiry CTA Banner + Map Preview (Soft Surface Grey #F8FAFC) */}
      <section className="border-t border-slate-200 bg-[#F8FAFC] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div className="rounded-2xl bg-[#102B52] p-8 text-white">
              <Badge variant="gold" className="bg-[#D9A441]/20 text-[#F4D08A]">
                Admissions • Pre-Nursery to Class X
              </Badge>
              <h2 className="mt-4 font-heading text-2xl font-bold sm:text-3xl">
                Plan a Campus Visit in Khordha
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">
                Submit an online Admission Enquiry and our School Office will
                connect with you to schedule a campus tour and share document
                guidelines.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/admissions"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D9A441] px-5 py-2.5 text-sm font-bold text-[#102B52] transition-[background-color,transform] duration-150 hover:bg-[#e5b354] active:scale-[0.98]"
                >
                  <span>Submit Admission Enquiry</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/30 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  <span>Contact Office</span>
                </Link>
              </div>
            </div>

            <Card className="p-6">
              <div className="flex items-start gap-3">
                <MapPin
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6E1B]"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-heading text-base font-bold text-[#102B52]">
                    Campus Location — Khordha, Odisha
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {settings.address_line}
                  </p>
                </div>
              </div>

              {settings.google_maps_embed_url ? (
                <div className="mt-4 aspect-16/9 overflow-hidden rounded-xl border border-slate-200">
                  <iframe
                    src={settings.google_maps_embed_url}
                    title="Sigma Public School Khordha Map"
                    className="h-full w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              ) : (
                <div className="mt-4 flex aspect-16/9 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] p-6 text-center">
                  <p className="text-sm text-slate-600">
                    Google Map embed URL to be updated by School Office via CMS.
                  </p>
                </div>
              )}
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
