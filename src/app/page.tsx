import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  Compass,
  FileCheck2,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import {
  getPublishedGallery,
  getPublishedNotices,
  getSchoolSettings,
} from "@/lib/data";

export const dynamic = "force-dynamic";

const ACADEMIC_STAGES = [
  {
    title: "Foundational Stage",
    classes: "Pre-Nursery, Nursery, LKG & UKG",
    description:
      "Play-way, phonics, numeracy, storytelling, motor skills, and joyful socialisation in a warm, child-safe environment.",
    icon: Sparkles,
  },
  {
    title: "Preparatory & Middle Stage",
    classes: "Classes I to VIII",
    description:
      "Structured conceptual learning across Languages, Mathematics, Science, Social Studies, Computer Education, and Co-Scholastics.",
    icon: BookOpen,
  },
  {
    title: "Secondary Stage",
    classes: "Classes IX & X",
    description:
      "Focused academic mentoring, laboratory practicals, analytical problem-solving, and disciplined Class X Board preparation.",
    icon: GraduationCap,
  },
];

const CAMPUS_HIGHLIGHTS = [
  {
    title: "Smart & Ventilated Classrooms",
    description:
      "Well-lit, age-appropriate learning spaces designed for focused classroom engagement from Pre-Nursery to Class X.",
    icon: Building2,
  },
  {
    title: "Science, Math & Computer Labs",
    description:
      "Dedicated practical laboratories supporting hands-on experimentation and digital literacy.",
    icon: Compass,
  },
  {
    title: "Library & Reading Corner",
    description:
      "Curated reference books, storybooks, and periodicals to build lifelong reading habits.",
    icon: BookOpen,
  },
  {
    title: "Safe & Hygienic Campus",
    description:
      "CCTV-monitored campus, fire safety compliance, clean drinking water, and dedicated medical first-aid support.",
    icon: ShieldCheck,
  },
];

export default async function HomePage() {
  const [settings, notices, gallery] = await Promise.all([
    getSchoolSettings(),
    getPublishedNotices(4),
    getPublishedGallery(4),
  ]);

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#102B52] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(217,164,65,0.16),transparent_55%)]"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D9A441]/40 bg-[#D9A441]/15 px-3.5 py-1 text-xs font-semibold text-[#D9A441]">
              <Award className="h-3.5 w-3.5" />
              <span>
                Est. {settings.established_year} • Khordha, Odisha •{" "}
                {settings.classes_offered}
              </span>
            </div>

            <h1 className="mt-5 font-heading text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Nurturing Strong Foundations &amp; Character Since 1994
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-200 sm:text-lg">
              Welcome to <strong>{settings.school_name}</strong>, Khordha,
              Odisha. We provide structured, child-centred school education from{" "}
              <strong>Pre-Nursery to Class X</strong> in a safe, disciplined,
              and welcoming campus.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/admissions"
                className="inline-flex items-center gap-2 rounded-xl bg-[#D9A441] px-6 py-3.5 text-sm font-bold text-[#102B52] shadow-sm transition hover:bg-[#e5b354]"
              >
                <span>Admission Enquiry</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/mandatory-public-disclosure"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <FileCheck2 className="h-4 w-4 text-[#D9A441]" />
                <span>Mandatory Public Disclosure</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Academic Stages Showcase */}
      <section className="bg-[#F8FAFC] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#1D4F91]">
                Academic Continuum
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold text-[#102B52] sm:text-3xl">
                Pre-Nursery to Class X
              </h2>
            </div>
            <Link
              href="/academics"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4F91] hover:underline"
            >
              <span>Explore Academics</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {ACADEMIC_STAGES.map((stage) => {
              const Icon = stage.icon;
              return (
                <div
                  key={stage.title}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-[#1D4F91]/40 hover:shadow-md"
                >
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#102B52]/5 text-[#102B52]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-bold text-[#102B52]">
                    {stage.title}
                  </h3>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-[#D9A441]">
                    {stage.classes}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {stage.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Principal's Message & Live Notice Board */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Principal's Message Preview */}
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4F91]">
                <UserCheck className="h-4 w-4" />
                <span>From the Principal&apos;s Desk</span>
              </div>
              <h2 className="mt-2 font-heading text-2xl font-bold text-[#102B52]">
                A Message to Parents &amp; Students
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-700 sm:text-base">
                {settings.principal_message}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
                <div>
                  <p className="font-heading text-sm font-bold text-[#102B52]">
                    {settings.principal_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    Principal • {settings.principal_qualification}
                  </p>
                </div>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-[#102B52] transition hover:bg-slate-50"
                >
                  <span>Read Full Message</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Live Notice Board & Upcoming Events */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#D9A441]" />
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

              <ul className="mt-4 space-y-3">
                {notices.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                          item.type === "EVENT"
                            ? "bg-blue-50 text-[#1D4F91]"
                            : "bg-slate-100 text-[#102B52]"
                        }`}
                      >
                        {item.type}
                      </span>
                      {item.is_urgent && (
                        <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                          Important
                        </span>
                      )}
                      {item.event_date && (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <Calendar className="h-3 w-3" />
                          {item.event_date}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-heading text-sm font-bold text-[#102B52]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 line-clamp-2">
                      {item.summary}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Campus Infrastructure & Facilities */}
      <section className="bg-[#F8FAFC] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#1D4F91]">
                Campus Environment
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold text-[#102B52] sm:text-3xl">
                Infrastructure &amp; Facilities
              </h2>
            </div>
            <Link
              href="/facilities"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4F91] hover:underline"
            >
              <span>All Facilities</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CAMPUS_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#102B52] text-[#D9A441]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-heading text-base font-bold text-[#102B52]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Campus Gallery Preview Strip */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#1D4F91]">
                Life at Sigma Public School
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold text-[#102B52] sm:text-3xl">
                Campus Gallery
              </h2>
            </div>
            <Link
              href="/gallery"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4F91] hover:underline"
            >
              <span>Open Gallery</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {gallery.length > 0 ? (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {gallery.map((photo) => (
                <Link
                  key={photo.id}
                  href="/gallery"
                  className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
                >
                  <div className="aspect-4/3 overflow-hidden bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.image_url}
                      alt={photo.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3">
                    <p className="font-heading text-sm font-semibold text-[#102B52] truncate">
                      {photo.title}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] p-8 text-center">
              <p className="text-sm text-slate-600">
                Campus photographs are uploaded through the School Website CMS
                with parental consent.
              </p>
              <Link
                href="/gallery"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4F91] hover:underline"
              >
                <span>Visit Gallery Page</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Admission Enquiry Banner + Map Preview */}
      <section className="border-t border-slate-200 bg-[#F8FAFC] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div className="rounded-xl bg-[#102B52] p-8 text-white shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D9A441]">
                Admissions • Pre-Nursery to Class X
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold sm:text-3xl">
                Interested in Enrolling Your Child?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">
                Submit an online Admission Enquiry and our School Office in
                Khordha will connect with you to schedule a campus visit and
                share admission guidelines.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/admissions"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#D9A441] px-5 py-3 text-sm font-bold text-[#102B52] transition hover:bg-[#e5b354]"
                >
                  <span>Submit Admission Enquiry</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  <span>Contact Office</span>
                </Link>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 shrink-0 text-[#D9A441] mt-0.5" />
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
                <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 aspect-16/9">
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
                  <p className="text-sm text-slate-500">
                    Google Map embed URL to be updated by School Office via CMS.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
