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
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  getPublishedGallery,
  getPublishedNotices,
  getSchoolSettings,
} from "@/lib/data";

export const dynamic = "force-dynamic";

const ACADEMIC_WINGS = [
  {
    stage: "Foundational Wing",
    classes: "Pre-Nursery, Nursery, LKG & UKG",
    summary:
      "Play-way learning, phonics, early numeracy, storytelling, and joyful socialisation in a warm, child-safe setting.",
    icon: Sparkles,
  },
  {
    stage: "Preparatory & Middle Wing",
    classes: "Classes I to VIII",
    summary:
      "Structured conceptual learning across Languages, Mathematics, Science, Social Studies, and Computer Education.",
    icon: BookOpen,
  },
  {
    stage: "Secondary Wing",
    classes: "Classes IX & X",
    summary:
      "Focused academic mentoring, laboratory practicals, analytical problem-solving, and Class X Board preparation.",
    icon: GraduationCap,
  },
];

const FEATURED_FACILITIES = [
  {
    title: "Bright, Ventilated Classrooms",
    description:
      "Naturally lit, age-appropriate learning spaces designed for focused classroom engagement from Pre-Nursery to Class X.",
    image: "/images/facility-classroom.jpg",
    alt: "Illustrative sample of a sunlit school classroom",
  },
  {
    title: "Science & Computer Laboratories",
    description:
      "Dedicated practical laboratories supporting hands-on experimentation, scientific inquiry, and digital literacy.",
    image: "/images/facility-lab.jpg",
    alt: "Illustrative sample of a school science and computer laboratory",
  },
  {
    title: "Library & Reading Room",
    description:
      "Curated reference books, storybooks, and periodicals in a calm reading environment for lifelong learning habits.",
    image: "/images/facility-library.jpg",
    alt: "Illustrative sample of a school library reading room",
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
      {/* Band 1: Asymmetric Split Institutional Hero (White + Soft Ivory Surface) */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] bg-[#F8FAFC] lg:block"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            {/* Left: Editorial Value Proposition */}
            <div className="lg:col-span-6">
              <Badge variant="gold">
                <Award className="h-3.5 w-3.5 text-[#9A6E1B]" aria-hidden="true" />
                <span>
                  Est. {settings.established_year} • Khordha, Odisha •{" "}
                  {settings.classes_offered}
                </span>
              </Badge>

              <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight text-[#102B52] sm:text-5xl sm:leading-[1.08]">
                Nurturing Strong Foundations &amp; Character Since 1994
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Welcome to{" "}
                <strong className="font-semibold text-[#102B52]">
                  {settings.school_name}
                </strong>
                , Khordha, Odisha. We deliver structured, child-centred school
                education from{" "}
                <strong className="font-semibold text-[#102B52]">
                  Pre-Nursery to Class X
                </strong>{" "}
                in a safe, disciplined campus.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/admissions"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#102B52] px-6 py-3 text-sm font-bold text-white transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#1D4F91] active:scale-[0.98]"
                >
                  <span>Submit Admission Enquiry</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/mandatory-public-disclosure"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#102B52] transition-[background-color,border-color,transform] duration-150 hover:border-[#102B52] hover:bg-[#F8FAFC] active:scale-[0.98]"
                >
                  <FileCheck2
                    className="h-4 w-4 text-[#9A6E1B]"
                    aria-hidden="true"
                  />
                  <span>Mandatory Public Disclosure</span>
                </Link>
              </div>
            </div>

            {/* Right: Asymmetric Architectural Visual Composition */}
            <div className="lg:col-span-6">
              <div className="flex flex-col gap-3">
                <figure className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/facility-classroom.jpg"
                    alt="Illustrative sample of a sunlit classroom"
                    width={800}
                    height={500}
                    className="aspect-16/10 w-full object-cover"
                  />
                  <figcaption className="border-t border-slate-200 bg-white/95 px-3.5 py-2 text-[11px] font-medium text-slate-600">
                    Illustrative Sample — Replace with school campus photos in
                    Admin CMS
                  </figcaption>
                </figure>

                <div className="grid grid-cols-2 gap-3">
                  <figure className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/facility-lab.jpg"
                      alt="Illustrative sample of a science and computer laboratory"
                      width={480}
                      height={300}
                      className="aspect-16/10 w-full object-cover"
                    />
                  </figure>
                  <figure className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/facility-library.jpg"
                      alt="Illustrative sample of a school library and reading room"
                      width={480}
                      height={300}
                      className="aspect-16/10 w-full object-cover"
                    />
                  </figure>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 2: Royal Navy Institutional Continuum (Pre-Nursery to Class X) */}
      <section className="bg-[#102B52] py-16 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-white/15 pb-8 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-2xl font-bold text-white sm:text-3xl">
                Academic Wings: Pre-Nursery to Class X
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">
                Three structured stages guiding every learner from early
                childhood readiness to Class X Board preparation.
              </p>
            </div>
            <Link
              href="/academics"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#F4D08A] transition-colors duration-150 hover:text-white"
            >
              <span>Explore Curriculum &amp; Timings</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid divide-y divide-white/15 md:grid-cols-3 md:divide-x md:divide-y-0">
            {ACADEMIC_WINGS.map((wing) => {
              const Icon = wing.icon;
              return (
                <div
                  key={wing.stage}
                  className="py-6 md:px-7 md:py-2 first:md:pl-0 last:md:pr-0"
                >
                  <div className="flex items-center gap-2.5 text-[#D9A441]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    <span className="text-xs font-bold tracking-wide text-[#F4D08A]">
                      {wing.classes}
                    </span>
                  </div>
                  <h3 className="mt-3 font-heading text-xl font-bold text-white">
                    {wing.stage}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                    {wing.summary}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 3: Crisp White — Principal's Desk & Live Notice Board */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Editorial Principal's Message */}
            <div className="flex flex-col justify-between rounded-2xl bg-[#F8FAFC] p-6 sm:p-8 lg:col-span-7">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D4F91]">
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                  <span>From the Principal&apos;s Desk</span>
                </div>
                <h2 className="mt-2 font-heading text-2xl font-bold text-[#102B52]">
                  A Message to Parents &amp; Students
                </h2>
                <p className="mt-4 max-w-prose text-sm leading-relaxed text-slate-700 sm:text-base">
                  {settings.principal_message}
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5">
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
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#102B52] transition-colors duration-150 hover:border-[#102B52]"
                >
                  <span>Read Full Message</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Live Notice Board & Upcoming Events */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#9A6E1B]" aria-hidden="true" />
                  <h2 className="font-heading text-lg font-bold text-[#102B52]">
                    Notice Board &amp; Events
                  </h2>
                </div>
                <Link
                  href="/news"
                  className="text-xs font-semibold text-[#1D4F91] transition-colors duration-150 hover:underline"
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
            </div>
          </div>
        </div>
      </section>

      {/* Band 4: Soft Surface Grey — Campus Infrastructure & Facilities */}
      <section className="bg-[#F8FAFC] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#102B52] sm:text-3xl">
                Infrastructure &amp; Learning Spaces
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">
                Sample learning environments below are illustrative; replace with
                verified campus photography in the Admin CMS.
              </p>
            </div>
            <Link
              href="/facilities"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#1D4F91] transition-colors duration-150 hover:text-[#102B52] hover:underline"
            >
              <span>All Facilities</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {FEATURED_FACILITIES.map((item) => (
              <Card key={item.title} className="overflow-hidden">
                <div className="relative aspect-16/10 overflow-hidden bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt={item.alt}
                    width={640}
                    height={400}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-2 left-2 rounded-md bg-slate-900/80 px-2 py-0.5 text-[10px] font-medium text-white">
                    Illustrative Sample — Replace in Admin CMS
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="font-heading text-base font-bold text-[#102B52]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              </Card>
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

      {/* Band 5: Crisp White — Campus Gallery Preview */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="font-heading text-2xl font-bold text-[#102B52] sm:text-3xl">
              Campus Gallery
            </h2>
            <Link
              href="/gallery"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#1D4F91] transition-colors duration-150 hover:text-[#102B52] hover:underline"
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
                  className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors duration-150 hover:border-[#1D4F91]"
                >
                  <div className="aspect-4/3 overflow-hidden bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.image_url}
                      alt={photo.title}
                      width={480}
                      height={360}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-105"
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

      {/* Band 6: Soft Surface Grey — Admission Enquiry + Khordha Map */}
      <section className="border-t border-slate-200 bg-[#F8FAFC] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div className="rounded-2xl bg-[#102B52] p-8 text-white">
              <p className="text-xs font-semibold text-[#F4D08A]">
                Admissions • Pre-Nursery to Class X
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold sm:text-3xl">
                Plan a Campus Visit in Khordha
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">
                Submit an online Admission Enquiry and our School Office will
                call or message you to schedule a campus tour and share document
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
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/30 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-white/10"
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
