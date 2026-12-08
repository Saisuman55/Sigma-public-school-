import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Calendar,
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
    tag: "Foundational",
    title: "Early Years Wing",
    classes: "Pre-Nursery, Nursery, LKG & UKG",
    description:
      "Play-way learning, phonics, early numeracy, storytelling, motor skills, and joyful socialisation in a warm, child-safe environment.",
    icon: Sparkles,
  },
  {
    tag: "Preparatory & Middle",
    title: "Primary & Middle Wing",
    classes: "Classes I to VIII",
    description:
      "Structured conceptual learning across Languages, Mathematics, Science, Social Studies, Computer Education, and Co-Scholastics.",
    icon: BookOpen,
  },
  {
    tag: "Secondary",
    title: "Secondary Wing",
    classes: "Classes IX & X",
    description:
      "Focused academic mentoring, laboratory practicals, analytical problem-solving, and disciplined Class X Board preparation.",
    icon: GraduationCap,
  },
];

const FEATURED_FACILITIES = [
  {
    title: "Bright, Ventilated Classrooms",
    description:
      "Naturally lit, age-appropriate learning spaces designed for focused classroom engagement from Pre-Nursery to Class X.",
    image: "/images/facility-classroom.jpg",
    alt: "Bright and spacious classroom at Sigma Public School",
  },
  {
    title: "Science & Computer Laboratories",
    description:
      "Dedicated practical laboratories supporting hands-on experimentation, scientific inquiry, and digital literacy.",
    image: "/images/facility-lab.jpg",
    alt: "Science and computer laboratory facilities",
  },
  {
    title: "Library & Reading Room",
    description:
      "Curated reference books, storybooks, and periodicals in a calm reading environment for lifelong learning habits.",
    image: "/images/facility-library.jpg",
    alt: "Sunlit school library and reading room",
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
      {/* Light Editorial Split Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 bg-[#F8FAFC] lg:block"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            {/* Left: Editorial Copy & CTAs */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D9A441]/50 bg-[#D9A441]/10 px-3.5 py-1.5 text-xs font-semibold text-[#102B52]">
                <Award className="h-3.5 w-3.5 text-[#9A6E1B]" aria-hidden="true" />
                <span>
                  Est. {settings.established_year} • Khordha, Odisha •{" "}
                  {settings.classes_offered}
                </span>
              </div>

              <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight text-[#102B52] sm:text-5xl sm:leading-[1.1]">
                Nurturing Strong Foundations &amp; Character Since 1994
              </h1>

              <div
                aria-hidden="true"
                className="mt-5 h-1 w-16 rounded-full bg-[#D9A441]"
              />

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Welcome to{" "}
                <strong className="font-semibold text-[#102B52]">
                  {settings.school_name}
                </strong>
                , Khordha, Odisha. We offer structured, child-centred school
                education from{" "}
                <strong className="font-semibold text-[#102B52]">
                  Pre-Nursery to Class X
                </strong>{" "}
                in a safe, disciplined, and welcoming campus.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/admissions"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#102B52] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#1D4F91]"
                >
                  <span>Admission Enquiry</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/mandatory-public-disclosure"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#102B52] transition-colors hover:border-[#102B52] hover:bg-slate-50"
                >
                  <FileCheck2
                    className="h-4 w-4 text-[#9A6E1B]"
                    aria-hidden="true"
                  />
                  <span>Mandatory Public Disclosure</span>
                </Link>
              </div>
            </div>

            {/* Right: Campus Visual Composition */}
            <div className="lg:col-span-6">
              <div className="space-y-3">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/facility-classroom.jpg"
                    alt="Bright and spacious classroom at Sigma Public School, Khordha"
                    width={800}
                    height={600}
                    className="aspect-16/10 w-full object-cover"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/facility-lab.jpg"
                      alt="Science and computer laboratory"
                      width={480}
                      height={360}
                      className="aspect-16/10 w-full object-cover"
                    />
                  </div>
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/facility-library.jpg"
                      alt="School library and reading room"
                      width={480}
                      height={360}
                      className="aspect-16/10 w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Academic Stages Showcase */}
      <section className="bg-[#F8FAFC] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold text-[#1D4F91]">
                Academic Continuum
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold text-[#102B52] sm:text-3xl">
                Pre-Nursery to Class X
              </h2>
            </div>
            <Link
              href="/academics"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#1D4F91] transition-colors hover:text-[#102B52] hover:underline"
            >
              <span>Explore Academics</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {ACADEMIC_STAGES.map((stage) => {
              const Icon = stage.icon;
              return (
                <div
                  key={stage.title}
                  className="rounded-2xl border border-slate-200/90 border-t-2 border-t-[#D9A441] bg-white p-6 shadow-xs transition-colors hover:border-[#1D4F91]/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-[#102B52]/5 px-2.5 py-1 text-xs font-semibold text-[#102B52]">
                      {stage.tag}
                    </span>
                    <Icon
                      className="h-5 w-5 text-[#1D4F91]"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-bold text-[#102B52]">
                    {stage.title}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-[#9A6E1B]">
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
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Editorial Principal's Message Preview */}
            <div className="rounded-2xl border border-slate-200/90 border-l-4 border-l-[#D9A441] bg-white p-6 shadow-xs sm:p-8 lg:col-span-7">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4F91]">
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                <span>From the Principal&apos;s Desk</span>
              </div>
              <h2 className="mt-2 font-heading text-2xl font-bold text-[#102B52]">
                A Message to Parents &amp; Students
              </h2>
              <p className="mt-4 max-w-prose text-sm leading-relaxed text-slate-700 sm:text-base">
                {settings.principal_message}
              </p>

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
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-[#102B52] transition-colors hover:bg-slate-50"
                >
                  <span>Read Full Message</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Live Notice Board & Upcoming Events */}
            <div className="rounded-2xl border border-slate-200/90 bg-[#F8FAFC] p-6 shadow-xs lg:col-span-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#9A6E1B]" aria-hidden="true" />
                  <h2 className="font-heading text-lg font-bold text-[#102B52]">
                    Notice Board &amp; Events
                  </h2>
                </div>
                <Link
                  href="/news"
                  className="text-xs font-semibold text-[#1D4F91] transition-colors hover:underline"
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
            </div>
          </div>
        </div>
      </section>

      {/* Campus Infrastructure & Facilities with Photography */}
      <section className="bg-[#F8FAFC] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold text-[#1D4F91]">
                Campus Environment
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold text-[#102B52] sm:text-3xl">
                Infrastructure &amp; Facilities
              </h2>
            </div>
            <Link
              href="/facilities"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#1D4F91] transition-colors hover:text-[#102B52] hover:underline"
            >
              <span>All Facilities</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {FEATURED_FACILITIES.map((item) => (
              <div
                key={item.title}
                className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-colors hover:border-[#1D4F91]/40"
              >
                <div className="aspect-16/10 overflow-hidden bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt={item.alt}
                    width={640}
                    height={400}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <h3 className="font-heading text-base font-bold text-[#102B52]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-4">
            <div className="flex items-center gap-3">
              <ShieldCheck
                className="h-5 w-5 shrink-0 text-[#1D4F91]"
                aria-hidden="true"
              />
              <p className="text-sm text-slate-700">
                <strong className="text-[#102B52]">
                  Safe &amp; Hygienic Campus:
                </strong>{" "}
                CCTV monitoring, fire safety compliance, clean drinking water,
                and medical first-aid support.
              </p>
            </div>
            <Link
              href="/facilities"
              className="text-xs font-semibold text-[#1D4F91] hover:underline"
            >
              Safety Details
            </Link>
          </div>
        </div>
      </section>

      {/* Campus Gallery Preview Strip */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold text-[#1D4F91]">
                Life at Sigma Public School
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold text-[#102B52] sm:text-3xl">
                Campus Gallery
              </h2>
            </div>
            <Link
              href="/gallery"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#1D4F91] transition-colors hover:text-[#102B52] hover:underline"
            >
              <span>Open Gallery</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {gallery.length > 0 ? (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {gallery.map((photo) => (
                <Link
                  key={photo.id}
                  href="/gallery"
                  className="group overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs transition-colors hover:border-[#1D4F91]/40"
                >
                  <div className="aspect-4/3 overflow-hidden bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.image_url}
                      alt={photo.title}
                      width={480}
                      height={360}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3.5">
                    <p className="truncate font-heading text-sm font-semibold text-[#102B52]">
                      {photo.title}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] p-8 text-center">
              <p className="text-sm text-slate-600">
                Campus event photographs are published through the School
                Website CMS with parental consent.
              </p>
              <Link
                href="/gallery"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4F91] hover:underline"
              >
                <span>Visit Gallery Page</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Admission Enquiry Banner + Map Preview */}
      <section className="border-t border-slate-200 bg-[#F8FAFC] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div className="rounded-2xl bg-[#102B52] p-8 text-white shadow-sm">
              <p className="text-xs font-semibold text-[#F4D08A]">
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
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D9A441] px-5 py-2.5 text-sm font-bold text-[#102B52] transition-colors hover:bg-[#e5b354]"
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

            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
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
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
