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
import { PageBanner } from "@/components/PageBanner";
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
      <PageBanner
        eyebrow="Get in Touch"
        title={`Contact ${settings.school_name}`}
        breadcrumb="Contact"
        subtitle="Reach out to our School Office in Khordha, Odisha for admissions, campus visits, or general enquiries."
      />

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Contact Details */}
          <div className="space-y-4 lg:col-span-5">
            <div className="space-y-5 rounded-2xl border border-slate-200/90 bg-[#F8FAFC] p-6">
              <div className="flex items-start gap-3">
                <MapPin
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6E1B]"
                  aria-hidden="true"
                />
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
                <Clock
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6E1B]"
                  aria-hidden="true"
                />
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
                <Phone
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6E1B]"
                  aria-hidden="true"
                />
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
                    <p className="mt-1 text-sm text-slate-600">
                      To be updated by School Office
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6E1B]"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="font-heading text-sm font-bold text-[#102B52]">
                    Email
                  </h2>
                  {settings.email ? (
                    <a
                      href={`mailto:${settings.email}`}
                      className="mt-1 block break-all text-sm font-medium text-[#1D4F91] hover:underline"
                    >
                      {settings.email}
                    </a>
                  ) : (
                    <p className="mt-1 text-sm text-slate-600">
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
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-600"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Chat on WhatsApp</span>
                </a>
              )}
            </div>

            <div className="rounded-2xl bg-[#102B52] p-6 text-white">
              <h2 className="font-heading text-lg font-bold">
                Looking for Admissions?
              </h2>
              <p className="mt-1 text-sm text-slate-200">
                Submit an online Admission Enquiry for Pre-Nursery to Class X.
              </p>
              <Link
                href="/admissions"
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D9A441] px-4 py-2.5 text-xs font-bold text-[#102B52] transition-colors hover:bg-[#e5b354]"
              >
                <span>Open Admission Enquiry Form</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Map Embed */}
          <div className="lg:col-span-7">
            <div className="h-full rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
              {settings.google_maps_embed_url ? (
                <iframe
                  src={settings.google_maps_embed_url}
                  title="Sigma Public School Khordha Campus Map"
                  className="h-full min-h-[380px] w-full rounded-xl border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="flex h-full min-h-[380px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] p-8 text-center">
                  <MapPin
                    className="h-10 w-10 text-slate-400"
                    aria-hidden="true"
                  />
                  <h2 className="mt-3 font-heading text-base font-bold text-[#102B52]">
                    Campus Map Preview
                  </h2>
                  <p className="mt-1 max-w-md text-sm text-slate-600">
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
