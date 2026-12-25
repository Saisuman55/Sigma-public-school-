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
import { AdmissionPopup } from "@/components/AdmissionPopup";
import { Reveal } from "@/components/Reveal";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  getDisclosureInfo,
  getPublishedGallery,
  getPublishedNotices,
  getSchoolSettings,
} from "@/lib/data";
import {
  formatDisplayAddress,
  isPlaceholderValue,
  isSafeLinkUrl,
} from "@/lib/utils";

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

const WHY_CHOOSE_ITEMS = [
  {
    title: "Trusted Since 1994",
    desc: "Over three decades of nurturing Khordha learners from Pre-Nursery to Class X under Sigma Group of Association (COR No. 13266).",
    icon: Award,
  },
  {
    title: "Low-Burden TLM & Smart Classes",
    desc: "Stress-free NCERT/CBSE learning built on Teaching Learning Materials (TLM), Smart Classes, and Spoken English.",
    icon: BookOpen,
  },
  {
    title: "Practical Labs from Class I",
    desc: "Computer Education starting in Class I alongside hands-on Science Laboratory practicals and a curated reading library.",
    icon: Compass,
  },
  {
    title: "Values, Yoga & Co-Curriculars",
    desc: "Daily morning assembly values, yoga and meditation, sports meets, science fairs, and cultural programmes.",
    icon: HeartPulse,
  },
  {
    title: "Monthly PTMs & Progress Sharing",
    desc: "Weekly and monthly assessments with evaluated answer sheets reviewed directly with parents every month.",
    icon: UserCheck,
  },
  {
    title: "Safe Campus & School Transport",
    desc: "Dedicated school transport, fire and safe drinking-water compliance, and transparent CBSE Appendix-IX governance.",
    icon: ShieldCheck,
  },
];

const FACILITY_PILLARS = [
  {
    title: "Smart Classes",
    desc: "Audio-visual Smart Classrooms and sunlit, ventilated rooms from Pre-Nursery to Class X.",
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

  const hasPrincipalName = !isPlaceholderValue(settings.principal_name);
  const hasPrincipalQual = !isPlaceholderValue(
    settings.principal_qualification
  );
  const principalDisplayName = hasPrincipalName
    ? settings.principal_name
    : "Office of the Principal";
  const principalDisplayQual = hasPrincipalQual
    ? settings.principal_qualification
    : "Sigma Public School, Khordha";
  const calendarUrl =
    disclosure.academic_calendar_pdf_url || settings.academic_calendar_pdf_url;
  const hasSafeCalendarUrl = isSafeLinkUrl(calendarUrl);
  const hasSafeFeeUrl = isSafeLinkUrl(disclosure.fee_structure_pdf_url);
  const hasSafeMapEmbedUrl =
    isSafeLinkUrl(settings.google_maps_embed_url) &&
    /^https?:\/\//i.test(settings.google_maps_embed_url.trim());
  const displayAddress = formatDisplayAddress(settings.address_line);

  return (
    <div>
      <AdmissionPopup
        phone={settings.phone}
        whatsappNumber={settings.whatsapp_number}
        logoUrl={settings.logo_url || "/school-assets/logo.jpg"}
      />
      {/* 1. Asymmetric Split Hero (Royal Navy #102B52) */}
      <section className="relative overflow-hidden bg-[#102B52] text-white">
        <div
          aria-hidden="true"
          className="animate-ambient-glow pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(217,164,65,0.18),transparent_55%)]"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-12 lg:py-24">
          <div className="grid gap-8 sm:gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            {/* Left Column */}
            <div className="min-w-0 lg:col-span-7 animate-fade-up">
              <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.14em] text-[#F4D08A]">
                <span className="h-px w-6 shrink-0 bg-[#D9A441] sm:w-8" aria-hidden="true" />
                <span className="break-words">
                  EST. {settings.established_year} • KHORDHA, ODISHA •
                  PRE-NURSERY TO CLASS X
                </span>
              </div>

              <h1 className="mt-4 font-heading text-3xl font-extrabold leading-[1.15] tracking-tight text-white sm:mt-5 sm:text-5xl sm:leading-[1.08]">
                Strong Academic Foundations &amp; Character from Pre-Nursery to
                Class X
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-200 sm:mt-5 sm:text-lg">
                {settings.school_name} in Khordha, Odisha provides structured,
                child-centred school education from{" "}
                <strong className="font-semibold text-white">
                  Pre-Nursery to Class X
                </strong>{" "}
                in a disciplined, caring, and transparent campus environment.
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
                <Link
                  href="/admissions"
                  className="sps-btn sps-btn-primary group inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#B8862D] bg-[#D9A441] px-6 py-3 text-sm font-bold text-[#102B52] shadow-sm hover:bg-[#e5b354] sm:w-auto"
                >
                  <span>Admission Enquiry</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
                </Link>

                <Link
                  href="/academics"
                  className="sps-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-white/45 bg-[#16345E]/85 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1D4F91] sm:w-auto"
                >
                  <span>Explore Academics</span>
                </Link>

                <Link
                  href="/mandatory-public-disclosure"
                  className="sps-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#F4D08A]/70 bg-[#0B1F3D]/80 px-4 py-2.5 text-sm font-semibold text-[#F4D08A] shadow-sm hover:bg-[#1D4F91] hover:text-white sm:w-auto"
                >
                  <FileCheck2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Mandatory Public Disclosure</span>
                </Link>
              </div>
            </div>

            {/* Right Column: Solid Warm Paper Prospectus Card */}
            <div
              className="min-w-0 lg:col-span-5 animate-fade-up"
              style={{ animationDelay: "180ms" }}
            >
              <div className="rounded-2xl border border-[#DBD5C9] border-t-4 border-t-[#D9A441] bg-[#FAF8F4] p-5 text-[#102B52] shadow-xl sm:p-7">
                <div className="flex items-center justify-between gap-3 border-b border-[#DBD5C9] pb-4">
                  <div>
                    <h2 className="font-heading text-lg font-bold text-[#102B52]">
                      Academic Prospectus
                    </h2>
                    <p className="mt-0.5 text-xs font-medium text-[#3B495C]">
                      Four Academic Stages •{" "}
                      <span className="whitespace-nowrap">
                        Pre-Nursery to Class X
                      </span>
                    </p>
                  </div>
                  <div className="flex size-11 items-center justify-center rounded-xl border border-[#DBD5C9] bg-[#EFECE4] text-[#102B52]">
                    <GraduationCap className="h-5 w-5 text-[#9A6E1B]" aria-hidden="true" />
                  </div>
                </div>

                <ul className="mt-4 divide-y divide-[#DBD5C9] text-sm">
                  {NEP_STAGES.map((item) => (
                    <li
                      key={item.stage}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <span className="font-heading font-semibold text-[#102B52]">
                        {item.stage}
                      </span>
                      <span className="rounded-md border border-[#DBD5C9] bg-[#EFECE4] px-2.5 py-1 text-xs font-semibold text-[#102B52]">
                        {item.classes}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#DBD5C9] pt-3 text-xs">
                  <Link
                    href="/academics"
                    className="sps-btn inline-flex min-h-[44px] items-center font-bold text-[#1D4F91] hover:text-[#102B52]"
                  >
                    Curriculum &amp; Timings
                  </Link>
                  <Link
                    href="/admissions"
                    className="sps-btn inline-flex min-h-[44px] items-center font-semibold text-[#3B495C] hover:text-[#102B52]"
                  >
                    Enquire Now
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1b. Live School Notice Strip (sourced from getPublishedNotices) */}
      <section
        aria-label="Latest school announcement"
        className="border-b border-[#DBD5C9] bg-[#FAF8F4]"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-start gap-2.5 text-sm sm:items-center">
            <span className="mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#102B52] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#F4D08A] sm:mt-0">
              <Bell className="h-3 w-3 text-[#D9A441]" aria-hidden="true" />
              <span>{notices[0] ? notices[0].type : "Updates"}</span>
            </span>
            <p className="min-w-0 break-words font-semibold leading-snug text-[#102B52]">
              {notices[0]
                ? notices[0].title
                : "Admissions Open for Academic Session 2027–28 (Pre-Nursery to Class X)"}
            </p>
          </div>
          <Link
            href={notices[0] ? "/news" : "/admissions"}
            className="sps-btn group inline-flex min-h-[44px] shrink-0 items-center gap-1.5 self-start py-1 text-xs font-bold text-[#1D4F91] hover:text-[#102B52] sm:self-auto"
          >
            <span>{notices[0] ? "View All Notices" : "Enquire Now"}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* 2. Why Choose Us for Your Child (Muted Cool Slate-Tint #C9D3E0) */}
      <section className="border-b border-[#B3AA96] bg-[#C9D3E0] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center rounded-full border border-[#9E947E] bg-[#E4DDD0] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#102B52]">
                Parent Confidence
              </span>
              <h2 className="mt-3 font-heading text-2xl font-bold text-[#1E2A3A] sm:text-3xl">
                Why Choose Us for Your Child
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#2B384A] sm:text-base">
                Personal attention, stress-free academics, and open parent
                communication from Pre-Nursery to Class X in Khordha.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/admissions"
                className="sps-btn sps-btn-primary group inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#0B1F3D] bg-[#102B52] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:border-[#1D4F91] hover:bg-[#1D4F91] hover:shadow-md"
              >
                <span>Enquire for Admission</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
              <Link
                href="/about"
                className="sps-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#102B52]/70 bg-[#E4DDD0] px-5 py-2.5 text-sm font-bold text-[#102B52] shadow-xs hover:border-[#102B52] hover:bg-[#D4CCB9] hover:shadow-sm"
              >
                <span>Our Vision &amp; Legacy</span>
              </Link>
            </div>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {WHY_CHOOSE_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.title} delayMs={(idx % 3) * 110}>
                  <Card className="h-full p-6 shadow-xs transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:border-[#1D4F91]/70 hover:shadow-sm">
                    <div className="inline-flex size-11 items-center justify-center rounded-xl border border-[#D9A441]/50 bg-[#102B52] text-[#F4D08A] shadow-xs">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-heading text-lg font-bold text-[#1E2A3A]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#2B384A]">
                      {item.desc}
                    </p>
                  </Card>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Academic Journey Bento Grid (Warm Sandstone #D5CDBE) */}
      <section className="bg-[#D5CDBE] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#1E2A3A] sm:text-3xl">
                Academic Journey: Pre-Nursery to Class X
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#2B384A] sm:text-base">
                A clear, age-appropriate learning progression tailored to every
                stage of school life.
              </p>
            </div>
            <Link
              href="/academics"
              className="sps-btn group inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#1D4F91] hover:text-[#102B52] hover:underline"
            >
              <span>Explore Academics</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {NEP_STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              return (
                <Reveal key={stage.stage} delayMs={idx * 110}>
                  <Card className="h-full overflow-hidden shadow-xs transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:border-[#1D4F91]/60 hover:shadow-sm">
                    <div className="h-1.5 w-full bg-[#D9A441]" aria-hidden="true" />
                    <div className="p-6">
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex size-10 items-center justify-center rounded-xl bg-[#D4CCB9] text-[#102B52]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <Badge variant="gold">{stage.classes}</Badge>
                      </div>
                      <h3 className="mt-4 font-heading text-lg font-bold text-[#1E2A3A]">
                        {stage.stage}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#2B384A]">
                        {stage.summary}
                      </p>
                    </div>
                  </Card>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Editorial Principal's Message & Live Notice Board (Muted Cool Slate-Tint #C9D3E0) */}
      <section className="border-y border-[#B3AA96] bg-[#C9D3E0] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Principal's Message */}
            <Reveal className="lg:col-span-7">
              <Card className="flex h-full flex-col justify-between p-6 shadow-xs sm:p-8">
              <div className="grid gap-6 sm:grid-cols-12 sm:items-start">
                <div className="sm:col-span-4">
                  <div className="flex aspect-4/5 items-center justify-center overflow-hidden rounded-xl border border-[#B3AA96] bg-[#C9D3E0]">
                    {isSafeLinkUrl(settings.principal_photo_url) ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={settings.principal_photo_url}
                        alt="Principal of Sigma Public School, Khordha"
                        width={320}
                        height={400}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="p-4 text-center">
                        <UserCheck
                          className="mx-auto h-10 w-10 text-[#102B52]/60"
                          aria-hidden="true"
                        />
                        <p className="mt-2 text-[11px] font-medium text-[#2B384A]">
                          Office of the Principal
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-8">
                  <h2 className="font-heading text-2xl font-bold text-[#1E2A3A]">
                    From the Principal&apos;s Desk
                  </h2>
                  <blockquote className="mt-4 border-l-2 border-[#D9A441] pl-4 text-sm leading-relaxed text-[#2B384A] sm:text-base">
                    {settings.principal_message}
                  </blockquote>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#B3AA96] pt-5">
                <div>
                  <p className="font-heading text-sm font-bold text-[#1E2A3A]">
                    {principalDisplayName}
                  </p>
                  <p className="text-xs text-[#2B384A]">
                    Principal • {principalDisplayQual}
                  </p>
                </div>
                <Link
                  href="/about"
                  className="sps-btn group inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#9E947E] bg-[#D4CCB9] px-4 py-2 text-xs font-semibold text-[#102B52] hover:border-[#102B52] hover:bg-[#C2CEE0]"
                >
                  <span>About Our School</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </div>
              </Card>
            </Reveal>

            {/* Live Notice Board & Events */}
            <Reveal delayMs={140} className="lg:col-span-5">
              <Card className="h-full p-6 shadow-xs">
              <div className="flex items-center justify-between border-b border-[#B3AA96] pb-4">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#9A6E1B]" aria-hidden="true" />
                  <h2 className="font-heading text-lg font-bold text-[#1E2A3A]">
                    Notice Board &amp; Events
                  </h2>
                </div>
                <Link
                  href="/news"
                  className="sps-btn inline-flex min-h-[44px] items-center text-xs font-semibold text-[#1D4F91] hover:underline"
                >
                  View All
                </Link>
              </div>

              <ul className="mt-4 flex flex-col gap-3">
                {notices.map((item) => {
                  const hasPdf = isSafeLinkUrl(item.pdf_url);
                  const cardContent = (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={item.type === "EVENT" ? "navy" : "outline"}
                        >
                          {item.type}
                        </Badge>
                        {item.is_urgent && (
                          <Badge variant="amber">Important</Badge>
                        )}
                        {item.event_date && (
                          <span className="inline-flex items-center gap-1 text-xs text-[#2B384A]">
                            <Calendar className="h-3 w-3" aria-hidden="true" />
                            {item.event_date}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 flex items-center justify-between gap-2 font-heading text-sm font-bold text-[#1E2A3A] group-hover:text-[#1D4F91]">
                        <span className="min-w-0 break-words">{item.title}</span>
                        {hasPdf ? (
                          <ExternalLink
                            className="h-3.5 w-3.5 shrink-0 text-[#1D4F91]"
                            aria-hidden="true"
                          />
                        ) : (
                          <ArrowRight
                            className="h-3.5 w-3.5 shrink-0 text-[#1D4F91] transition-transform duration-150 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        )}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#2B384A]">
                        {item.summary}
                      </p>
                    </>
                  );

                  return (
                    <li key={item.id}>
                      {hasPdf ? (
                        <a
                          href={item.pdf_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group block rounded-xl border border-[#DDD7CA] bg-[#D4CCB9] p-4 transition-colors duration-150 hover:border-[#1D4F91]/50 hover:bg-[#C9D3E0]"
                        >
                          {cardContent}
                        </a>
                      ) : (
                        <Link
                          href={`/news#notice-${item.id}`}
                          className="group block rounded-xl border border-[#DDD7CA] bg-[#D4CCB9] p-4 transition-colors duration-150 hover:border-[#1D4F91]/50 hover:bg-[#C9D3E0]"
                        >
                          {cardContent}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
              </Card>
            </Reveal>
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
              className="sps-btn group inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#F4D08A] hover:text-white"
            >
              <span>Explore All Facilities</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FACILITY_PILLARS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.title} delayMs={idx * 100}>
                  <div className="sps-hover-lift h-full rounded-2xl border border-white/15 bg-[#16345E] p-6 transition-[transform,border-color,background-color] duration-200 ease-[var(--ease-out)] hover:border-[#D9A441]/60">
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
                </Reveal>
              );
            })}
          </div>

          <Reveal delayMs={120}>
            <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 bg-[#16345E]/70 p-5">
              {SAFETY_PILLARS.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.label}
                    className="sps-hover-lift inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#102B52] px-3.5 py-2 text-xs font-semibold text-slate-100 transition-[transform,border-color] duration-200 ease-[var(--ease-out)] hover:border-[#D9A441]/60"
                  >
                    <Icon className="h-4 w-4 text-[#D9A441]" aria-hidden="true" />
                    <span>{feat.label}</span>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* 5. Transparent Compliance & Admissions Band (Warm Alabaster #D5CDBE) */}
      <section className="bg-[#D5CDBE] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
          <Card className="p-6 shadow-xs sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-heading text-xl font-bold text-[#1E2A3A] sm:text-2xl">
                  Parent Resources &amp; Campus Visits
                </h2>
                <p className="mt-1 text-sm text-[#2B384A]">
                  Explore academic schedules, fee details, and schedule a campus
                  visit directly.
                </p>
              </div>
              <Link
                href="/admissions"
                className="sps-btn sps-btn-primary group inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1D4F91]"
              >
                <span>Admissions (Pre-Nursery – X)</span>
                <ArrowRight className="h-4 w-4 text-[#D9A441] transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">

              {hasSafeCalendarUrl ? (
                <a
                  href={calendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sps-btn group flex items-center justify-between rounded-xl border border-[#DDD7CA] bg-[#D4CCB9] p-4 text-sm font-semibold text-[#102B52] hover:border-[#1D4F91] hover:bg-[#C9D3E0]"
                >
                  <span>Annual Academic Calendar</span>
                  <ExternalLink className="h-4 w-4 text-[#1D4F91] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  href="/academics"
                  className="sps-btn group flex items-center justify-between rounded-xl border border-[#DDD7CA] bg-[#D4CCB9] p-4 text-sm font-semibold text-[#102B52] hover:border-[#1D4F91] hover:bg-[#C9D3E0]"
                >
                  <span>Academic Calendar</span>
                  <ArrowRight className="h-4 w-4 text-[#1D4F91] transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              )}

              {hasSafeFeeUrl ? (
                <a
                  href={disclosure.fee_structure_pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sps-btn group flex items-center justify-between rounded-xl border border-[#DDD7CA] bg-[#D4CCB9] p-4 text-sm font-semibold text-[#102B52] hover:border-[#1D4F91] hover:bg-[#C9D3E0]"
                >
                  <span>Fee Structure PDF</span>
                  <ExternalLink className="h-4 w-4 text-[#1D4F91] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  href="/contact"
                  className="sps-btn group flex items-center justify-between rounded-xl border border-[#DDD7CA] bg-[#D4CCB9] p-4 text-sm font-semibold text-[#102B52] hover:border-[#1D4F91] hover:bg-[#C9D3E0]"
                >
                  <span>Contact School Office</span>
                  <ArrowRight className="h-4 w-4 text-[#1D4F91] transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              )}

              <Link
                href="/admissions"
                className="sps-btn group flex items-center justify-between rounded-xl border border-[#DDD7CA] bg-[#D4CCB9] p-4 text-sm font-semibold text-[#102B52] hover:border-[#1D4F91] hover:bg-[#C9D3E0]"
              >
                <span>Schedule Campus Visit</span>
                <ArrowRight className="h-4 w-4 text-[#1D4F91] transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
          </Card>

          {/* Campus Gallery Preview */}
          {gallery.length > 0 && (
            <div>
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl font-bold text-[#1E2A3A]">
                  Campus Gallery
                </h2>
                <Link
                  href="/gallery"
                  className="sps-btn inline-flex min-h-[44px] items-center text-xs font-semibold text-[#1D4F91] hover:underline"
                >
                  View All Photos
                </Link>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {gallery.map((photo, idx) => (
                  <Reveal key={photo.id} delayMs={idx * 100}>
                    <Link
                      href="/gallery"
                      className="sps-hover-lift group block h-full overflow-hidden rounded-xl border border-[#B3AA96] bg-[#E4DDD0] transition-[transform,border-color,box-shadow] duration-200 ease-[var(--ease-out)] hover:border-[#1D4F91]/70 hover:shadow-md"
                    >
                    <div className="aspect-4/3 overflow-hidden bg-[#D4CCB9]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.image_url}
                        alt={photo.title}
                        width={480}
                        height={360}
                        className="sps-hover-zoom h-full w-full object-cover transition-transform duration-200 ease-[var(--ease-out)]"
                      />
                    </div>
                    <p className="truncate p-3 font-heading text-xs font-semibold text-[#1E2A3A]">
                      {photo.title}
                    </p>
                  </Link>
                  </Reveal>
                ))}
              </div>
            </div>
          )}

          {/* Admission Enquiry CTA + Map Preview */}
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div className="rounded-2xl bg-[#102B52] p-6 text-white sm:p-8">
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
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link
                  href="/admissions"
                  className="sps-btn sps-btn-primary group inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#D9A441] px-5 py-2.5 text-sm font-bold text-[#102B52] hover:bg-[#e5b354] sm:w-auto"
                >
                  <span>Submit Admission Enquiry</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
                <Link
                  href="/contact"
                  className="sps-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/30 bg-[#16345E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4F91] sm:w-auto"
                >
                  <span>Contact Office</span>
                </Link>
              </div>
            </div>

            <Card className="p-5 shadow-xs sm:p-6">
              <div className="flex items-start gap-3">
                <MapPin
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6E1B]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h3 className="font-heading text-base font-bold text-[#1E2A3A]">
                    Campus Location — Khordha, Odisha
                  </h3>
                  <p className="mt-1 break-words text-sm text-[#2B384A]">
                    {displayAddress}
                  </p>
                </div>
              </div>

              {hasSafeMapEmbedUrl ? (
                <div className="mt-4 aspect-16/9 overflow-hidden rounded-xl border border-[#B3AA96]">
                  <iframe
                    src={settings.google_maps_embed_url}
                    title="Sigma Public School Khordha Map"
                    className="h-full w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              ) : (
                <div className="mt-4 flex aspect-16/9 items-center justify-center rounded-xl border border-dashed border-[#9E947E] bg-[#D4CCB9] p-6 text-center">
                  <p className="text-sm text-[#2B384A]">
                    Campus map details to be updated by School Office.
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
