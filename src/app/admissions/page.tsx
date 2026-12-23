import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  FileCheck2,
  FileText,
  HelpCircle,
  School,
} from "lucide-react";
import { AgeEligibilityChecker } from "@/components/AgeEligibilityChecker";
import { BilingualAdmissionSummary } from "@/components/BilingualAdmissionSummary";
import { FeeStructureTable } from "@/components/FeeStructureTable";
import { MobileQuickActionBar } from "@/components/MobileQuickActionBar";
import { PageBanner } from "@/components/PageBanner";
import { ParentFaqAccordion } from "@/components/ParentFaqAccordion";
import { Reveal } from "@/components/Reveal";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getSchoolSettings } from "@/lib/data";
import { isPlaceholderValue, normalizeTelHref } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admissions (Pre-Nursery to Class X)",
  description:
    "Admission process, class overview (Pre-Nursery to Class X), document checklist, FAQs, and online Admission Enquiry Form for Sigma Public School, Khordha.",
};

const STEPS = [
  {
    step: "Step 01",
    title: "Online Enquiry",
    desc: "Submit the form below to receive a unique reference number from our School Office.",
  },
  {
    step: "Step 02",
    title: "Campus Visit",
    desc: "Visit the Khordha campus with your child during office hours for interaction.",
  },
  {
    step: "Step 03",
    title: "Document Verification",
    desc: "Submit required age proof, transfer certificate (where applicable), and photos.",
  },
  {
    step: "Step 04",
    title: "Enrolment",
    desc: "Complete admission formalities directly at the School Office.",
  },
];

const DOCUMENTS = [
  "Birth Certificate (issued by Municipal Corporation / Competent Authority)",
  "Aadhaar Card (ward, father, and mother / guardian for verification)",
  "Transfer Certificate (TC) from previous school (where applicable)",
  "Previous Class Progress Report / Mark Sheet (where applicable)",
  "Passport-size photographs of the student, parents/guardians, and a Family Photo",
  "Completed Admission Application Form (available at School Office)",
];

const FAQS = [
  {
    q: "Why choose Sigma Public School, Khordha for my child?",
    a: "Established in 1994 and managed by Sigma Group of Association (State NOC Approved / COR No. 13266), Sigma Public School offers low-burden, stress-free NCERT/CBSE education from Pre-Nursery to Class X using Teaching Learning Materials (TLM), Smart Classes, Computer Education from Class I, Science Laboratory practicals, Spoken English, daily morning assembly & yoga values, monthly Parent-Teacher Meetings with evaluated answer sheets, dedicated school transport, and transparent CBSE Appendix-IX disclosure.",
  },
  {
    q: "What are the age eligibility criteria and Readiness Test?",
    a: "Age eligibility is reckoned as on 1st April of the admission year: 3+ years for Nursery, 4+ years for LKG, and 5+ years for UKG / Std-I. Admission includes a Readiness Test / child-friendly interaction at the Khordha campus.",
  },
  {
    q: "Which classes are offered at Sigma Public School?",
    a: "Sigma Public School offers classes strictly from Pre-Nursery to Class X (Foundational: Pre-Nursery–UKG; Preparatory: Classes I–V; Middle: Classes VI–VIII; Secondary: Classes IX–X).",
  },
  {
    q: "What are the school timings and where can I view the Fee Structure?",
    a: "School hours run from 8:00 AM – 5:00 PM (divided into two shifts; confirm your child's class shift with the School Office). Fee Structure details are published under Section C of Mandatory Public Disclosure.",
  },
  {
    q: "Is any admission fee or registration payment collected online?",
    a: "No. This website only records your Admission Enquiry so our School Office in Khordha can contact you and schedule a campus visit.",
  },
  {
    q: "How will the School Office contact me after I submit an enquiry?",
    a: "You can choose your preferred callback method (Phone Call, WhatsApp, or Email) and preferred time window directly in the enquiry form.",
  },
];

export const dynamic = "force-dynamic";

export default async function AdmissionsPage() {
  const settings = await getSchoolSettings();
  const hasPhone =
    !isPlaceholderValue(settings.phone) && normalizeTelHref(settings.phone) !== "";
  const telHref = hasPhone ? normalizeTelHref(settings.phone) : "";
  const whatsappDigits = !isPlaceholderValue(settings.whatsapp_number)
    ? settings.whatsapp_number.replace(/\D/g, "")
    : "";
  const whatsappUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits}`
    : "";

  return (
    <div className="bg-[#D5CDBE] pb-20 md:pb-0">
      <PageBanner
        title="Admissions & Online Enquiry"
        breadcrumb="Admissions"
        subtitle="Enquire for Foundational (Pre-Nursery to UKG), Preparatory (Classes I–V), Middle (Classes VI–VIII), and Secondary (Classes IX–X) admissions in Khordha."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admissions/enquiry"
            className="sps-btn sps-btn-primary group inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 border-[#B8862D] bg-[#D9A441] px-5 py-2.5 text-sm font-bold text-[#102B52] shadow-sm hover:bg-[#e5b354] hover:shadow-md"
          >
            <span>Open Online Enquiry Form</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
          <Link
            href="/admissions/status"
            className="sps-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
          >
            <span>Track Application Status</span>
          </Link>
        </div>
      </PageBanner>

      {/* Process Band */}
      <section className="border-b border-[#B3AA96] bg-[#C9D3E0] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-2xl font-bold text-[#1E2A3A]">
            Four-Step Admission Process
          </h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((item, idx) => (
              <Reveal key={item.step} delayMs={idx * 100}>
                <Card className="flex h-full flex-col justify-between p-5 transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#1D4F91]/60 hover:shadow-sm">
                  <div>
                    <Badge variant="navy" className="tabular-nums">
                      {item.step}
                    </Badge>
                    <h3 className="mt-3 font-heading text-base font-bold text-[#1E2A3A]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#2B384A]">
                      {item.desc}
                    </p>
                  </div>
                  {item.step === "Step 01" && (
                    <Link
                      href="/admissions/enquiry"
                      className="sps-btn group mt-4 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-[#0B1F3D] bg-[#102B52] px-4 py-2 text-xs font-bold text-white shadow-sm hover:border-[#1D4F91] hover:bg-[#1D4F91] hover:shadow-md"
                    >
                      <span>Online Enquiry</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  )}
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Overview, Accordion Checklist/FAQs & Enquiry Form */}
      <section className="bg-[#D5CDBE] py-14">
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
          <Reveal>
            <BilingualAdmissionSummary />
          </Reveal>

          <Reveal>
            <AgeEligibilityChecker />
          </Reveal>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="min-w-0 p-5 sm:p-6 lg:col-span-5">
              <div className="flex items-center gap-2 text-[#1D4F91]">
                <School className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-heading text-xl font-bold text-[#1E2A3A]">
                  Class-Wise Overview
                </h2>
              </div>
              <ul className="mt-4 flex flex-col gap-3 text-sm text-[#2B384A]">
                <li className="rounded-xl border border-[#DDD7CA] bg-[#D4CCB9] p-3.5">
                  <strong className="text-[#102B52]">Foundational:</strong>{" "}
                  Pre-Nursery, Nursery, LKG &amp; UKG
                </li>
                <li className="rounded-xl border border-[#DDD7CA] bg-[#D4CCB9] p-3.5">
                  <strong className="text-[#102B52]">Preparatory:</strong>{" "}
                  Classes I, II, III, IV &amp; V
                </li>
                <li className="rounded-xl border border-[#DDD7CA] bg-[#D4CCB9] p-3.5">
                  <strong className="text-[#102B52]">Middle:</strong> Classes
                  VI, VII &amp; VIII
                </li>
                <li className="rounded-xl border border-[#DDD7CA] bg-[#D4CCB9] p-3.5">
                  <strong className="text-[#102B52]">Secondary:</strong> Classes
                  IX &amp; X
                </li>
              </ul>

              <div className="mt-5 rounded-xl border border-[#B3AA96] bg-[#D4CCB9] p-4">
                <div className="flex items-center gap-2 text-[#102B52]">
                  <CalendarCheck
                    className="h-4 w-4 text-[#9A6E1B]"
                    aria-hidden="true"
                  />
                  <h3 className="font-heading text-sm font-bold">
                    Age Eligibility &amp; Interaction (as on 1st April)
                  </h3>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#2B384A]">
                  <strong>3+</strong> Nursery • <strong>4+</strong> LKG •{" "}
                  <strong>5+</strong> UKG / Std-I, followed by a Readiness Test
                  and parent-child interaction at the campus.
                </p>
              </div>
            </Card>

            <div className="min-w-0 space-y-4 lg:col-span-7">
              <div className="flex items-center gap-2 text-[#1D4F91]">
                <HelpCircle className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-heading text-xl font-bold text-[#102B52]">
                  Document Checklist &amp; Parent FAQs
                </h2>
              </div>
              <ParentFaqAccordion documents={DOCUMENTS} faqs={FAQS} />

              <Card className="p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#102B52]">
                      <Clock
                        className="h-4 w-4 text-[#9A6E1B]"
                        aria-hidden="true"
                      />
                      <span>
                        School Timings: 8:00 AM – 5:00 PM (Two Shifts)
                      </span>
                    </div>
                    <p className="text-xs text-[#2B384A]">
                      Confirm your child&apos;s shift with the School Office and
                      review our published Fee Structure under Section C.
                    </p>
                  </div>
                  <Link
                    href="#fee-structure"
                    className="sps-btn group inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#102B52] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4F91] sm:w-auto"
                  >
                    <FileCheck2
                      className="h-4 w-4 text-[#D9A441]"
                      aria-hidden="true"
                    />
                    <span>View Fee Structure</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </Card>
            </div>
          </div>

          <FeeStructureTable />

          <Card className="p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-2xl space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4F91]">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>Online Enquiry Form</span>
                </div>
                <h2 className="font-heading text-2xl font-bold text-[#102B52]">
                  Ready to Submit an Admission Enquiry?
                </h2>
                <p className="text-sm text-[#2B384A]">
                  Use our dedicated Admission Enquiry page to share your
                  ward&apos;s details and request a callback from the School
                  Office in Khordha. No online payment is collected.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/admissions/enquiry"
                  className="sps-btn sps-btn-primary group inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 border-[#B8862D] bg-[#D9A441] px-5 py-2.5 text-sm font-bold text-[#102B52] shadow-sm hover:bg-[#e5b354] hover:shadow-md"
                >
                  <span>Go to Enquiry Form</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  href="/admissions/apply"
                  className="sps-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 border-[#0B1F3D] bg-[#102B52] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:border-[#1D4F91] hover:bg-[#1D4F91]"
                >
                  <span>Full Application Form</span>
                </Link>
              </div>
            </div>
          </Card>
        </div>
      </section>

      <MobileQuickActionBar
        telHref={telHref}
        whatsappUrl={whatsappUrl}
        enquireHref="/admissions/enquiry"
      />
    </div>
  );
}
