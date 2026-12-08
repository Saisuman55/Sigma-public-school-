import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { getSchoolSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact Sigma Public School, Khordha, Odisha — official address, office hours, phone, email, WhatsApp, and campus map.",
};

export default async function ContactPage() {
  const settings = await getSchoolSettings();
  const whatsappDigits = settings.whatsapp_number.replace(/\D/g, "");
  const whatsappUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits}`
    : "";

  return (
    <div className="bg-white">
      <section className="bg-[#102B52] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#D9A441]">
            Get in Touch
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">
            Contact {settings.school_name}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
            Reach out to our School Office in Khordha, Odisha for admissions,
            campus visits, or general enquiries.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Contact Details */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 space-y-5">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 shrink-0 text-[#D9A441] mt-0.5" />
                <div>
                  <h2 className="font-heading text-sm font-bold text-[#102B52]">
                    Campus Address
                  </h2>
                  <p className="mt-1 text-sm text-slate-700">
                    {settings.address_line}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 shrink-0 text-[#D9A441] mt-0.5" />
                <div>
                  <h2 className="font-heading text-sm font-bold text-[#102B52]">
                    Office Hours
                  </h2>
                  <p className="mt-1 text-sm text-slate-700">
                    {settings.office_hours}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 shrink-0 text-[#D9A441] mt-0.5" />
                <div>
                  <h2 className="font-heading text-sm font-bold text-[#102B52]">
                    Phone
                  </h2>
                  {settings.phone ? (
                    <a
                      href={`tel:${settings.phone}`}
                      className="mt-1 block text-sm font-medium text-[#1D4F91] hover:underline"
                    >
                      {settings.phone}
                    </a>
                  ) : (
                    <p className="mt-1 text-sm text-slate-500">
                      To be updated by School Office
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 shrink-0 text-[#D9A441] mt-0.5" />
                <div>
                  <h2 className="font-heading text-sm font-bold text-[#102B52]">
                    Email
                  </h2>
                  {settings.email ? (
                    <a
                      href={`mailto:${settings.email}`}
                      className="mt-1 block text-sm font-medium text-[#1D4F91] hover:underline"
                    >
                      {settings.email}
                    </a>
                  ) : (
                    <p className="mt-1 text-sm text-slate-500">
                      To be updated by School Office
                    </p>
                  )}
                </div>
              </div>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Chat on WhatsApp</span>
                </a>
              )}
            </div>

            <div className="rounded-xl bg-[#102B52] p-6 text-white">
              <h2 className="font-heading text-lg font-bold">
                Looking for Admissions?
              </h2>
              <p className="mt-1 text-sm text-slate-200">
                Submit an online Admission Enquiry for Pre-Nursery to Class X.
              </p>
              <Link
                href="/admissions"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#D9A441] px-4 py-2.5 text-xs font-bold text-[#102B52] hover:bg-[#e5b354]"
              >
                <span>Open Admission Enquiry Form</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Map Embed */}
          <div className="lg:col-span-7">
            <div className="h-full rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              {settings.google_maps_embed_url ? (
                <iframe
                  src={settings.google_maps_embed_url}
                  title="Sigma Public School Khordha Campus Map"
                  className="min-h-[380px] h-full w-full rounded-lg border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="flex min-h-[380px] h-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] p-8 text-center">
                  <MapPin className="h-10 w-10 text-slate-400" />
                  <h2 className="mt-3 font-heading text-base font-bold text-[#102B52]">
                    Campus Map Preview
                  </h2>
                  <p className="mt-1 max-w-md text-sm text-slate-500">
                    Google Maps Embed URL to be updated by the School Office via
                    Website CMS Settings.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
