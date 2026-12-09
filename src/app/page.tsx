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
    desc: "Over three decades of nurturing Khordha learners from Pre-Nursery to Class X under Sigma Education Academy (COR No. 13266).",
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
      />
      {/* 1. Asymmetric Split Hero (Royal Navy #2a2137) */}
      <section className="relative overflow-hidden bg-[#2a2137] text-white">
        <div
          aria-hidden="true"
          className="animate-ambient-glow pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(217,164,65,0.18),transparent_55%)]"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            {/* Left Column */}
            <div className="lg:col-span-7 animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#f29a1f]/50 bg-[#f29a1f]/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#f8c677]">
                <Award className="h-3.5 w-3.5 text-[#f29a1f]" aria-hidden="true" />
                <span>
                  EST. {settings.established_year} • KHORDHA, ODISHA • AFFILIATED
                  TO CBSE, NEW DELHI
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

              <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
                <Link
                  href="/admissions"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#d98212] bg-[#f29a1f] px-6 py-3 text-sm font-bold text-[#2a2137] shadow-sm transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#e5b354] active:scale-[0.98] sm:w-auto"
                >
                  <span>Admission Enquiry</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/academics"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-white/35 bg-[#4a3a5f] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#c93418] active:scale-[0.98] sm:w-auto"
                >
                  <BookOpen
                    className="h-4 w-4 text-[#f29a1f]"
                    aria-hidden="true"
                  />
                  <span>Explore Academics</span>
                </Link>
              </div>
            </div>

            {/* Right Column: School At-a-Glance Card */}
            <div
              className="lg:col-span-5 animate-fade-up"
              style={{ animationDelay: "180ms" }}
            >
              <div className="rounded-2xl border border-white/15 bg-[#4a3a5f]/90 p-6 shadow-xl sm:p-7">
                <div className="flex items-center justify-between border-b border-white/15 pb-4">
                  <div>
                    <h2 className="font-heading text-lg font-bold text-white">
                      School At-a-Glance
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Four Academic Stages •{" "}
                      <span className="whitespace-nowrap">
                        Pre-Nursery to Class X
                      </span>
                    </p>
                  </div>
                  <div className="flex size-11 items-center justify-center rounded-xl border border-[#f29a1f]/40 bg-[#2a2137] text-[#f29a1f]">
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
                      <span className="rounded-md bg-[#2a2137] px-2.5 py-1 text-xs font-semibold text-[#f8c677]">
                        {item.classes}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4 text-xs">
                  <Link
                    href="/academics"
                    className="font-semibold text-[#f8c677] transition-colors hover:text-white"
                  >
                    Curriculum &amp; Timings
                  </Link>
                  <Link
                    href="/facilities"
                    className="font-semibold text-slate-200 transition-colors hover:text-white"
                  >
                    Campus &amp; Facilities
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

      {/* 1b. Live School Notice Strip (sourced from getPublishedNotices) */}
      <section
        aria-label="Latest school announcement"
        className="border-b border-[#CBBFA4] bg-[#F5ECD7]"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 text-sm">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#2a2137] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#f8c677]">
              <Bell className="h-3 w-3 text-[#f29a1f]" aria-hidden="true" />
              <span>{notices[0] ? notices[0].type : "Updates"}</span>
            </span>
            <p className="truncate font-semibold text-[#2a2137]">
              {notices[0]
                ? notices[0].title
                : "Admissions Open for Academic Session 2027–28 (Pre-Nursery to Class X)"}
            </p>
          </div>
          <Link
            href={notices[0] ? "/news" : "/admissions"}
            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-[#c93418] transition-colors hover:text-[#2a2137]"
          >
            <span>{notices[0] ? "View All Notices" : "Enquire Now"}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* 2. Why Choose Us for Your Child (Muted Cool Slate-Tint #CFE2F3) */}
      <section className="border-b border-[#CBBFA4] bg-[#CFE2F3] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center rounded-full border border-[#c7c9d3] bg-[#F5ECD7] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#2a2137]">
                Parent Confidence
              </span>
              <h2 className="mt-3 font-heading text-2xl font-bold text-[#1e2130] sm:text-3xl">
                Why Choose Us for Your Child
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#5e606b] sm:text-base">
                Personal attention, stress-free academics, and open parent
                communication from Pre-Nursery to Class X in Khordha.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/admissions"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#1e2130] bg-[#2a2137] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-[background-color,border-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-[#c93418] hover:bg-[#c93418] hover:shadow-md active:scale-[0.98]"
              >
                <span>Enquire for Admission</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/about"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#2a2137]/70 bg-[#F5ECD7] px-5 py-2.5 text-sm font-bold text-[#2a2137] shadow-xs transition-[background-color,border-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-[#2a2137] hover:bg-[#E2EEF9] hover:shadow-sm active:scale-[0.98]"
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
                  <Card className="h-full p-6 shadow-xs transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:border-[#c93418]/70 hover:shadow-sm">
                    <div className="inline-flex size-11 items-center justify-center rounded-xl border border-[#f29a1f]/50 bg-[#2a2137] text-[#f8c677] shadow-xs">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-heading text-lg font-bold text-[#1e2130]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5e606b]">
                      {item.desc}
                    </p>
                  </Card>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Academic Journey Bento Grid (Warm Sandstone #EFE3C8) */}
      <section className="bg-[#EFE3C8] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#1e2130] sm:text-3xl">
                Academic Journey: Pre-Nursery to Class X
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#5e606b] sm:text-base">
                A clear, age-appropriate learning progression tailored to every
                stage of school life.
              </p>
            </div>
            <Link
              href="/academics"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#c93418] transition-colors hover:text-[#2a2137] hover:underline"
            >
              <span>Explore Academics</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {NEP_STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              return (
                <Reveal key={stage.stage} delayMs={idx * 110}>
                  <Card className="h-full overflow-hidden shadow-xs transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:border-[#c93418]/60 hover:shadow-sm">
                    <div className="h-1.5 w-full bg-[#f29a1f]" aria-hidden="true" />
                    <div className="p-6">
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex size-10 items-center justify-center rounded-xl bg-[#E2EEF9] text-[#2a2137]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <Badge variant="gold">{stage.classes}</Badge>
                      </div>
                      <h3 className="mt-4 font-heading text-lg font-bold text-[#1e2130]">
                        {stage.stage}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#5e606b]">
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

      {/* 3. Editorial Principal's Message & Live Notice Board (Muted Cool Slate-Tint #CFE2F3) */}
      <section className="border-y border-[#CBBFA4] bg-[#CFE2F3] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Principal's Message */}
            <Reveal className="lg:col-span-7">
              <Card className="flex h-full flex-col justify-between p-6 shadow-xs sm:p-8">
              <div className="grid gap-6 sm:grid-cols-12 sm:items-start">
                <div className="sm:col-span-4">
                  <div className="flex aspect-4/5 items-center justify-center overflow-hidden rounded-xl border border-[#CBBFA4] bg-[#CFE2F3]">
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
                          className="mx-auto h-10 w-10 text-[#2a2137]/60"
                          aria-hidden="true"
                        />
                        <p className="mt-2 text-[11px] font-medium text-[#5e606b]">
                          Office of the Principal
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-8">
                  <h2 className="font-heading text-2xl font-bold text-[#1e2130]">
                    From the Principal&apos;s Desk
                  </h2>
                  <blockquote className="mt-4 border-l-2 border-[#f29a1f] pl-4 text-sm leading-relaxed text-[#5e606b] sm:text-base">
                    {settings.principal_message}
                  </blockquote>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#CBBFA4] pt-5">
                <div>
                  <p className="font-heading text-sm font-bold text-[#1e2130]">
                    {principalDisplayName}
                  </p>
                  <p className="text-xs text-[#5e606b]">
                    Principal • {principalDisplayQual}
                  </p>
                </div>
                <Link
                  href="/about"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#c7c9d3] bg-[#E2EEF9] px-4 py-2 text-xs font-semibold text-[#2a2137] transition-colors hover:border-[#2a2137] hover:bg-[#CFE2F3]"
                >
                  <span>About Our School</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              </Card>
            </Reveal>

            {/* Live Notice Board & Events */}
            <Reveal delayMs={140} className="lg:col-span-5">
              <Card className="h-full p-6 shadow-xs">
              <div className="flex items-center justify-between border-b border-[#CBBFA4] pb-4">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#c93418]" aria-hidden="true" />
                  <h2 className="font-heading text-lg font-bold text-[#1e2130]">
                    Notice Board &amp; Events
                  </h2>
                </div>
                <Link
                  href="/news"
                  className="text-xs font-semibold text-[#c93418] hover:underline"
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
                          <span className="inline-flex items-center gap-1 text-xs text-[#5e606b]">
                            <Calendar className="h-3 w-3" aria-hidden="true" />
                            {item.event_date}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 flex items-center justify-between gap-2 font-heading text-sm font-bold text-[#1e2130] group-hover:text-[#c93418]">
                        <span>{item.title}</span>
                        {hasPdf ? (
                          <ExternalLink
                            className="h-3.5 w-3.5 shrink-0 text-[#c93418]"
                            aria-hidden="true"
                          />
                        ) : (
                          <ArrowRight
                            className="h-3.5 w-3.5 shrink-0 text-[#c93418] transition-transform duration-150 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        )}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5e606b]">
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
                          className="group block rounded-xl border border-[#CBBFA4] bg-[#E2EEF9] p-4 transition-colors duration-150 hover:border-[#c93418]/50 hover:bg-[#CFE2F3]"
                        >
                          {cardContent}
                        </a>
                      ) : (
                        <Link
                          href="/news"
                          className="group block rounded-xl border border-[#CBBFA4] bg-[#E2EEF9] p-4 transition-colors duration-150 hover:border-[#c93418]/50 hover:bg-[#CFE2F3]"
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

      {/* 4. Campus Facilities & Student Safety Band (Deep Royal Navy #2a2137) */}
      <section className="bg-[#2a2137] py-20 text-white lg:py-24">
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
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#f8c677] transition-colors hover:text-white"
            >
              <span>Explore All Facilities</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FACILITY_PILLARS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.title} delayMs={idx * 100}>
                  <div className="h-full rounded-2xl border border-white/15 bg-[#4a3a5f] p-6 transition-[transform,border-color,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#f29a1f]/60">
                    <div className="inline-flex size-10 items-center justify-center rounded-xl bg-[#f29a1f]/15 text-[#f29a1f]">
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
            <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 bg-[#4a3a5f]/70 p-5">
              {SAFETY_PILLARS.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.label}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#2a2137] px-3.5 py-2 text-xs font-semibold text-slate-100 transition-[transform,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#f29a1f]/60"
                  >
                    <Icon className="h-4 w-4 text-[#f29a1f]" aria-hidden="true" />
                    <span>{feat.label}</span>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* 5. Transparent Compliance & Admissions Band (Warm Alabaster #EFE3C8) */}
      <section className="bg-[#EFE3C8] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
          <Card className="p-6 shadow-xs sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-heading text-xl font-bold text-[#1e2130] sm:text-2xl">
                  Parent Resources &amp; Campus Visits
                </h2>
                <p className="mt-1 text-sm text-[#5e606b]">
                  Explore academic schedules, fee details, and schedule a campus
                  visit directly.
                </p>
              </div>
              <Link
                href="/admissions"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#2a2137] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#c93418]"
              >
                <span>Admissions (Pre-Nursery – X)</span>
                <ArrowRight className="h-4 w-4 text-[#f29a1f]" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">

              {hasSafeCalendarUrl ? (
                <a
                  href={calendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-[#CBBFA4] bg-[#E2EEF9] p-4 text-sm font-semibold text-[#2a2137] transition-colors hover:border-[#c93418] hover:bg-[#CFE2F3]"
                >
                  <span>Annual Academic Calendar</span>
                  <ExternalLink className="h-4 w-4 text-[#c93418]" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  href="/academics"
                  className="flex items-center justify-between rounded-xl border border-[#CBBFA4] bg-[#E2EEF9] p-4 text-sm font-semibold text-[#2a2137] transition-colors hover:border-[#c93418] hover:bg-[#CFE2F3]"
                >
                  <span>Academic Calendar</span>
                  <ArrowRight className="h-4 w-4 text-[#c93418]" aria-hidden="true" />
                </Link>
              )}

              {hasSafeFeeUrl ? (
                <a
                  href={disclosure.fee_structure_pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-[#CBBFA4] bg-[#E2EEF9] p-4 text-sm font-semibold text-[#2a2137] transition-colors hover:border-[#c93418] hover:bg-[#CFE2F3]"
                >
                  <span>Fee Structure PDF</span>
                  <ExternalLink className="h-4 w-4 text-[#c93418]" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  href="/contact"
                  className="flex items-center justify-between rounded-xl border border-[#CBBFA4] bg-[#E2EEF9] p-4 text-sm font-semibold text-[#2a2137] transition-colors hover:border-[#c93418] hover:bg-[#CFE2F3]"
                >
                  <span>Contact School Office</span>
                  <ArrowRight className="h-4 w-4 text-[#c93418]" aria-hidden="true" />
                </Link>
              )}

              <Link
                href="/admissions"
                className="flex items-center justify-between rounded-xl border border-[#CBBFA4] bg-[#E2EEF9] p-4 text-sm font-semibold text-[#2a2137] transition-colors hover:border-[#c93418] hover:bg-[#CFE2F3]"
              >
                <span>Schedule Campus Visit</span>
                <ArrowRight className="h-4 w-4 text-[#c93418]" aria-hidden="true" />
              </Link>
            </div>
          </Card>

          {/* Campus Gallery Preview */}
          {gallery.length > 0 && (
            <div>
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xl font-bold text-[#1e2130]">
                  Campus Gallery
                </h2>
                <Link
                  href="/gallery"
                  className="text-xs font-semibold text-[#c93418] hover:underline"
                >
                  View All Photos
                </Link>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {gallery.map((photo, idx) => (
                  <Reveal key={photo.id} delayMs={idx * 100}>
                    <Link
                      href="/gallery"
                      className="group block h-full overflow-hidden rounded-xl border border-[#CBBFA4] bg-[#F5ECD7] transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#c93418]/70 hover:shadow-md"
                    >
                    <div className="aspect-4/3 overflow-hidden bg-[#E2EEF9]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.image_url}
                        alt={photo.title}
                        width={480}
                        height={360}
                        className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
                      />
                    </div>
                    <p className="truncate p-3 font-heading text-xs font-semibold text-[#1e2130]">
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
            <div className="rounded-2xl bg-[#2a2137] p-8 text-white">
              <Badge variant="gold" className="bg-[#f29a1f]/20 text-[#f8c677]">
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
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#f29a1f] px-5 py-2.5 text-sm font-bold text-[#2a2137] transition-[background-color,transform] duration-150 hover:bg-[#e5b354] active:scale-[0.98]"
                >
                  <span>Submit Admission Enquiry</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/30 bg-[#4a3a5f] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#c93418]"
                >
                  <span>Contact Office</span>
                </Link>
              </div>
            </div>

            <Card className="p-6 shadow-xs">
              <div className="flex items-start gap-3">
                <MapPin
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#c93418]"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-heading text-base font-bold text-[#1e2130]">
                    Campus Location — Khordha, Odisha
                  </h3>
                  <p className="mt-1 text-sm text-[#5e606b]">
                    {displayAddress}
                  </p>
                </div>
              </div>

              {hasSafeMapEmbedUrl ? (
                <div className="mt-4 aspect-16/9 overflow-hidden rounded-xl border border-[#CBBFA4]">
                  <iframe
                    src={settings.google_maps_embed_url}
                    title="Sigma Public School Khordha Map"
                    className="h-full w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              ) : (
                <div className="mt-4 flex aspect-16/9 items-center justify-center rounded-xl border border-dashed border-[#c7c9d3] bg-[#E2EEF9] p-6 text-center">
                  <p className="text-sm text-[#5e606b]">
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
