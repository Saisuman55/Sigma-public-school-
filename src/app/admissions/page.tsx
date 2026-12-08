import type { Metadata } from "next";
import { CheckCircle2, FileText, HelpCircle, School } from "lucide-react";
import { AdmissionEnquiryForm } from "@/components/AdmissionEnquiryForm";
import { PageBanner } from "@/components/PageBanner";
import { Accordion, AccordionItem } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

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
  "Transfer Certificate (TC) from previous school (for Class II and above)",
  "Previous Class Progress Report / Mark Sheet (where applicable)",
  "Passport-size photographs of the student and parents/guardians",
  "Aadhaar Card / Address Proof of Parent/Guardian (for verification)",
];

const FAQS = [
  {
    q: "Which classes are offered at Sigma Public School?",
    a: "Sigma Public School offers classes strictly from Pre-Nursery to Class X (Foundational: Pre-Nursery–UKG; Preparatory: Classes I–V; Middle: Classes VI–VIII; Secondary: Classes IX–X).",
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

export default function AdmissionsPage() {
  return (
    <div className="bg-[#D5CDBE]">
      <PageBanner
        title="Admissions & Online Enquiry"
        breadcrumb="Admissions"
        subtitle="Enquire for Foundational (Pre-Nursery to UKG), Preparatory (Classes I–V), Middle (Classes VI–VIII), and Secondary (Classes IX–X) admissions in Khordha."
      />

      {/* Process Band */}
      <section className="border-b border-[#B3AA96] bg-[#C9D3E0] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading text-2xl font-bold text-[#1E2A3A]">
            Four-Step Admission Process
          </h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((item) => (
              <Card key={item.step} className="p-5">
                <Badge variant="navy" className="tabular-nums">
                  {item.step}
                </Badge>
                <h3 className="mt-3 font-heading text-base font-bold text-[#1E2A3A]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#2B384A]">
                  {item.desc}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Overview, Accordion Checklist/FAQs & Enquiry Form */}
      <section className="bg-[#D5CDBE] py-14">
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="p-6 lg:col-span-5">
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
            </Card>

            <div className="space-y-4 lg:col-span-7">
              <div className="flex items-center gap-2 text-[#1D4F91]">
                <HelpCircle className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-heading text-xl font-bold text-[#102B52]">
                  Document Checklist &amp; Parent FAQs
                </h2>
              </div>
              <Accordion>
                <AccordionItem
                  title="Required Documents at Admission Verification"
                  defaultOpen
                >
                  <ul className="flex flex-col gap-2.5 text-sm text-slate-700">
                    {DOCUMENTS.map((doc) => (
                      <li key={doc} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6E1B]"
                          aria-hidden="true"
                        />
                        <span>{doc}</span>
                      </li>
                    ))}
                  </ul>
                </AccordionItem>
                {FAQS.map((faq) => (
                  <AccordionItem key={faq.q} title={faq.q}>
                    <p>{faq.a}</p>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>

          <Card id="enquiry-form" className="p-6 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4F91]">
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>Online Enquiry Form</span>
            </div>
            <h2
              id="enquiry-form-heading"
              className="mt-1 font-heading text-2xl font-bold text-[#102B52]"
            >
              Submit Admission Enquiry
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Fields marked with <span className="text-red-600">*</span> are
              required. No fee or payment is collected on this website.
            </p>

            <div className="mt-6">
              <AdmissionEnquiryForm />
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
