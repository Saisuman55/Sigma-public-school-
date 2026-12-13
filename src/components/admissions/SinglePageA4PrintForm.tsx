"use client";

import Image from "next/image";
import type { AdmissionDocumentRequirement, AllowedClass } from "@/lib/types";

export interface SinglePageA4PrintProps {
  schoolName: string;
  logoUrl: string;
  establishedYear: number;
  addressLine: string;
  affiliationNo: string;
  schoolCode: string;
  activeSession: string;
  referenceNo?: string;
  applyingClass: AllowedClass | "";
  studentName: string;
  dateOfBirth: string;
  gender: string;
  socialCategory: string;
  nationality: string;
  motherTongue: string;
  bloodGroup: string;
  requiresSupport: boolean;
  fatherName: string;
  fatherOccupation: string;
  motherName: string;
  motherOccupation: string;
  guardianName: string;
  guardianRelationship: string;
  primaryMobile: string;
  alternateMobile: string;
  email: string;
  address: string;
  city: string;
  stateName: string;
  pinCode: string;
  previousSchool: string;
  previousSchoolAddress: string;
  previousSchoolRecognition: string;
  previousBoard: string;
  lastClassAttended: string;
  lastClassPassed: string;
  previousAcademicSession: string;
  previousResultSummary: string;
  yearOfPassing: string;
  tcStatus: string;
  tcNumber: string;
  tcIssueDate: string;
  transferReason: string;
  previousBoardRegNo: string;
  rule73Reason: string;
  mediaPublicityConsent: boolean;
  documentRequirements: AdmissionDocumentRequirement[];
}

function v(val: string | undefined, blank = "_____________________"): string {
  const t = val?.trim();
  return t ? t : blank;
}

export function SinglePageA4PrintForm(p: SinglePageA4PrintProps) {
  const fullAddress = [p.address, p.city, p.stateName, p.pinCode]
    .map((s) => s?.trim())
    .filter(Boolean)
    .join(", ");

  return (
    <div
      className="print-only-block a4-single-page bg-white text-black text-[8pt] leading-[1.25] font-sans"
      aria-hidden="true"
    >
      {/* Top Institutional Header + Photo Box */}
      <div className="flex items-start justify-between gap-3 border-b-2 border-[#102B52] pb-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Image
            src={p.logoUrl || "/school-assets/logo.jpg"}
            alt={`${p.schoolName} Logo`}
            width={52}
            height={52}
            className="h-12 w-12 shrink-0 rounded border border-[#102B52] object-contain p-0.5 bg-white"
          />
          <div className="min-w-0">
            <p className="text-[7pt] font-bold uppercase tracking-wider text-[#102B52]">
              Est. {p.establishedYear || 1994} • Pre-Nursery to Class X • CBSE / NCERT
            </p>
            <h1 className="text-[13pt] font-extrabold uppercase tracking-tight text-[#102B52] leading-tight">
              {p.schoolName}
            </h1>
            <p className="text-[7.5pt] text-slate-700">{p.addressLine}</p>
            <p className="text-[7.5pt] text-slate-800">
              Affiliation No: <strong>{p.affiliationNo}</strong> • School Code:{" "}
              <strong>{p.schoolCode}</strong>
            </p>
          </div>
        </div>

        <div className="shrink-0 flex flex-col items-center justify-center border border-dashed border-slate-600 w-[25mm] h-[31mm] text-center px-1">
          <span className="text-[6.5pt] font-bold uppercase text-[#102B52] leading-tight">
            Affix Student Passport Photo
          </span>
          <span className="mt-0.5 text-[6pt] text-slate-600">3.5 × 4.5 cm</span>
        </div>
      </div>

      {/* Title & Office Strip */}
      <div className="mt-1.5 flex items-center justify-between bg-[#102B52] text-white px-2.5 py-1 text-[8pt] font-bold">
        <span>ADMISSION APPLICATION FORM (SESSION {p.activeSession})</span>
        <span>
          {p.referenceNo ? `REF: ${p.referenceNo}` : "OFFICE FORM NO: ______________"}
        </span>
      </div>

      <p className="mt-1 border border-slate-400 bg-slate-50 px-2 py-0.5 text-[6.8pt] leading-tight text-slate-800">
        <strong>RTE Act, 2009 (Sec. 13):</strong> No capitation fee or screening procedure is permitted for admission.{" "}
        <strong>Disclaimer:</strong> Submission of this form does not guarantee admission; final admission is subject to eligibility, original document verification &amp; seat availability.
      </p>

      {/* SECTION A */}
      <div className="mt-1.5 border border-slate-500">
        <div className="bg-slate-200 px-2 py-0.5 text-[7.5pt] font-bold uppercase text-[#102B52] border-b border-slate-400">
          Section A — Student Particulars
        </div>
        <div className="grid grid-cols-3 gap-x-3 gap-y-1 p-1.5 text-[7.5pt]">
          <div className="col-span-2">
            <strong>Student Name (Block Letters):</strong>{" "}
            <span className="uppercase font-semibold">{v(p.studentName, "___________________________________")}</span>
          </div>
          <div>
            <strong>Class Applied:</strong>{" "}
            <span className="font-bold">{v(p.applyingClass, "_____________")}</span>
          </div>
          <div>
            <strong>Date of Birth:</strong> {v(p.dateOfBirth, "____/____/______")}
          </div>
          <div>
            <strong>Gender:</strong> {v(p.gender, "M / F / Other")}
          </div>
          <div>
            <strong>Nationality:</strong> {v(p.nationality, "Indian")}
          </div>
          <div>
            <strong>Category:</strong> {v(p.socialCategory, "Gen / SC / ST / OBC / EWS")}
          </div>
          <div>
            <strong>Mother Tongue:</strong> {v(p.motherTongue, "______________")}
          </div>
          <div>
            <strong>Blood Group / CWSN:</strong> {v(p.bloodGroup, "____")} /{" "}
            {p.requiresSupport ? "Support Req." : "No"}
          </div>
        </div>
      </div>

      {/* SECTION B */}
      <div className="mt-1.5 border border-slate-500">
        <div className="bg-slate-200 px-2 py-0.5 text-[7.5pt] font-bold uppercase text-[#102B52] border-b border-slate-400">
          Section B — Parent / Lawful Guardian Particulars
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 p-1.5 text-[7.5pt]">
          <div>
            <strong>Father&apos;s Name:</strong> {v(p.fatherName)}
            {p.fatherOccupation ? ` (${p.fatherOccupation})` : ""}
          </div>
          <div>
            <strong>Mother&apos;s Name:</strong> {v(p.motherName)}
            {p.motherOccupation ? ` (${p.motherOccupation})` : ""}
          </div>
          <div>
            <strong>Guardian &amp; Relation (if any):</strong>{" "}
            {p.guardianName ? `${p.guardianName} (${p.guardianRelationship})` : "______________________"}
          </div>
          <div>
            <strong>Primary Mobile:</strong> {v(p.primaryMobile, "________________")}
            {p.alternateMobile ? ` / Alt: ${p.alternateMobile}` : ""}
          </div>
          <div>
            <strong>Email:</strong> {v(p.email, "___________________________")}
          </div>
          <div>
            <strong>PIN Code:</strong> {v(p.pinCode, "________")}
          </div>
          <div className="col-span-2">
            <strong>Residential Address:</strong>{" "}
            {v(fullAddress, "_______________________________________________________________________")}
          </div>
        </div>
      </div>

      {/* SECTION C */}
      <div className="mt-1.5 border border-slate-500">
        <div className="bg-slate-200 px-2 py-0.5 text-[7.5pt] font-bold uppercase text-[#102B52] border-b border-slate-400">
          Section C — Previous Academic Record (Classes II–X Mandatory; Class I if Applicable)
        </div>
        <div className="grid grid-cols-3 gap-x-3 gap-y-1 p-1.5 text-[7.5pt]">
          <div className="col-span-2">
            <strong>Previous School &amp; Address:</strong>{" "}
            {v(
              [p.previousSchool, p.previousSchoolAddress].filter(Boolean).join(", "),
              "__________________________________________"
            )}
          </div>
          <div>
            <strong>Board / Recog.:</strong>{" "}
            {v(
              [p.previousBoard, p.previousSchoolRecognition].filter(Boolean).join(" • "),
              "CBSE / ICSE / State"
            )}
          </div>
          <div>
            <strong>Last Class Attended / Passed:</strong>{" "}
            {v(p.lastClassAttended, "_______")} / {v(p.lastClassPassed, "_______")}
          </div>
          <div>
            <strong>Session / Year / Result:</strong>{" "}
            {v(p.previousAcademicSession || p.yearOfPassing, "______")}{" "}
            {p.previousResultSummary ? `(${p.previousResultSummary})` : ""}
          </div>
          <div>
            <strong>TC Status / No. / Date:</strong> {v(p.tcStatus, "___________")}
            {p.tcNumber ? ` (#${p.tcNumber})` : ""}
            {p.tcIssueDate ? ` dt. ${p.tcIssueDate}` : ""}
          </div>
          <div className="col-span-3">
            <strong>Transfer Reason / Class X Rule 7.3 &amp; Reg. No.:</strong>{" "}
            {v(
              [p.transferReason, p.previousBoardRegNo ? `Reg: ${p.previousBoardRegNo}` : "", p.rule73Reason]
                .filter(Boolean)
                .join(" | "),
              "_______________________________________________________________________"
            )}
          </div>
        </div>
      </div>

      {/* SECTION D */}
      <div className="mt-1.5 border border-slate-500">
        <div className="bg-slate-200 px-2 py-0.5 text-[7.5pt] font-bold uppercase text-[#102B52] border-b border-slate-400">
          Section D — Documents Checklist (Originals Required for Physical Verification at Office)
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 p-1.5 text-[7.2pt]">
          {p.documentRequirements.slice(0, 8).map((req) => (
            <div key={req.requirement_key} className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 border border-slate-700 shrink-0" />
              <span className="truncate">
                {req.label} {req.is_required ? "*" : "(Opt.)"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION E + SIGNATURES */}
      <div className="mt-1.5 border border-slate-500 p-1.5 space-y-1.5 text-[7pt]">
        <div className="font-bold uppercase text-[#102B52]">
          Section E — Declarations, DPDP Act 2023 Parental Consent &amp; Office Verification
        </div>
        <p className="leading-tight text-slate-800">
          [✓] <strong>Declaration &amp; Consent:</strong> I declare that the student&apos;s Name, DOB, and submitted documents are accurate. Under the DPDP Act 2023 &amp; Rules 2025, I consent to Sigma Public School processing these details strictly for admission evaluation and verification, and confirm I am an adult (18+) parent/lawful guardian whose ID will be verified at the School Office prior to enrolment.
        </p>
        <p className="leading-tight text-slate-800">
          [{p.mediaPublicityConsent ? "✓" : " "}] <strong>Optional Media Consent:</strong>{" "}
          I permit school event photos/videos in newsletters/campus gallery (optional; not required for admission).
        </p>

        <div className="grid grid-cols-2 gap-3 pt-2 text-[7.3pt]">
          <div className="border border-slate-400 p-2 flex flex-col justify-between min-h-[22mm]">
            <div className="text-[6.8pt] text-slate-600">
              I have read and agree to the Privacy Policy &amp; Admission Terms.
            </div>
            <div className="pt-4 border-t border-slate-500 flex justify-between font-bold text-[#102B52]">
              <span>Parent / Lawful Guardian Signature</span>
              <span>Date: ___/___/20___</span>
            </div>
          </div>

          <div className="border border-[#102B52] p-2 space-y-1">
            <div className="font-bold uppercase text-[7pt] text-[#102B52]">
              For School Office Use Only
            </div>
            <div>Originals Verified By: ______________________ Date: ___/___/20___</div>
            <div>Class Allotted: __________ Admission No.: ________________</div>
            <div className="pt-2">Principal Signature &amp; Seal: _____________________________</div>
          </div>
        </div>
      </div>
    </div>
  );
}
