import type { Metadata } from "next";
import { CheckCircle2, ClipboardList, FileText, School } from "lucide-react";
import { AdmissionEnquiryForm } from "@/components/AdmissionEnquiryForm";

export const metadata: Metadata = {
  title: "Admissions (Pre-Nursery to Class X)",
  description:
    "Admission process, class overview (Pre-Nursery to Class X), document checklist, and online Admission Enquiry Form for Sigma Public School, Khordha.",
};

const STEPS = [
  {
    step: "01",
    title: "Online Enquiry",
    desc: "Submit the admission enquiry form below to receive a reference number.",
  },
  {
    step: "02",
    title: "Campus Visit",
    desc: "Visit the Khordha campus with your child during office hours for interaction.",
  },
  {
    step: "03",
    title: "Document Verification",
    desc: "Submit required age proof, transfer certificate (where applicable), and photos.",
  },
  {
    step: "04",
    title: "Enrolment",
    desc: "Complete admission formalities at the School Office.",
  },
];

const DOCUMENTS = [
  "Birth Certificate (issued by Municipal Corporation / Competent Authority)",
  "Transfer Certificate (TC) from previous school (for Class II and above)",
  "Previous Class Progress Report / Mark Sheet (where applicable)",
  "Passport-size photographs of the student and parents/guardians",
  "Aadhaar Card / Address Proof of Parent/Guardian (for verification)",
];

export default function AdmissionsPage() {
  return (
    <div className="bg-white">
      <section className="bg-[#102B52] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#D9A441]">
            Pre-Nursery to Class X Only
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">
            Admissions &amp; Online Enquiry
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
            We welcome admission enquiries for Foundational (Pre-Nursery to
            UKG), Preparatory (Classes I–V), Middle (Classes VI–VIII), and
            Secondary (Classes IX–X).
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-14 sm:px-6 lg:px-8">
        {/* Process Timeline */}
        <section>
          <h2 className="font-heading text-2xl font-bold text-[#102B52]">
            Admission Process
          </h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5"
              >
                <span className="inline-block rounded-lg bg-[#102B52] px-2.5 py-1 text-xs font-bold text-[#D9A441]">
                  Step {item.step}
                </span>
                <h3 className="mt-3 font-heading text-base font-bold text-[#102B52]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Overview + Checklist */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 text-[#1D4F91]">
              <School className="h-5 w-5" />
              <h2 className="font-heading text-xl font-bold text-[#102B52]">
                Class-Wise Overview
              </h2>
            </div>
            <ul className="mt-4 space-y-3 text-sm text-slate-700">
              <li className="rounded-lg bg-[#F8FAFC] p-3">
                <strong className="text-[#102B52]">Foundational:</strong>{" "}
                Pre-Nursery, Nursery, LKG &amp; UKG
              </li>
              <li className="rounded-lg bg-[#F8FAFC] p-3">
                <strong className="text-[#102B52]">Preparatory:</strong>{" "}
                Classes I, II, III, IV &amp; V
              </li>
              <li className="rounded-lg bg-[#F8FAFC] p-3">
                <strong className="text-[#102B52]">Middle:</strong> Classes VI,
                VII &amp; VIII
              </li>
              <li className="rounded-lg bg-[#F8FAFC] p-3">
                <strong className="text-[#102B52]">Secondary:</strong> Classes
                IX &amp; X
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 text-[#1D4F91]">
              <ClipboardList className="h-5 w-5" />
              <h2 className="font-heading text-xl font-bold text-[#102B52]">
                Document Checklist
              </h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
              {DOCUMENTS.map((doc) => (
                <li key={doc} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D9A441] mt-0.5" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Online Admission Enquiry Form */}
        <section
          id="enquiry-form"
          className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4F91]">
            <FileText className="h-4 w-4" />
            <span>Online Enquiry</span>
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
        </section>
      </div>
    </div>
  );
}
