import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { MobileQuickActionBar } from "@/components/MobileQuickActionBar";
import { PageBanner } from "@/components/PageBanner";
import { getSchoolSettings } from "@/lib/data";
import {
  formatDisplayAddress,
  isPlaceholderValue,
  isSafeLinkUrl,
  normalizeTelHref,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact Sigma Public School, Khordha, Odisha — official address, office hours, phone, email, WhatsApp, and campus map.",
};

const VERIFIED_HELPLINES = [
  "+91 8249457004",
  "+91 7008937074",
  "+91 9439361634",
];

function digitKey(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export default async function ContactPage() {
  const settings = await getSchoolSettings();
  const displayAddress = formatDisplayAddress(settings.address_line);

  const hasPrimaryPhone =
    !isPlaceholderValue(settings.phone) && normalizeTelHref(settings.phone) !== "";
  const primaryTelHref = hasPrimaryPhone ? normalizeTelHref(settings.phone) : "";
  const seenDigits = new Set<string>();
  if (hasPrimaryPhone) {
    seenDigits.add(digitKey(settings.phone));
  }

  const landline = "06755-221029";
  const showLandline = !seenDigits.has(digitKey(landline));
  if (showLandline) {
    seenDigits.add(digitKey(landline));
  }

  const additionalHelplines = VERIFIED_HELPLINES.filter((num) => {
    const key = digitKey(num);
    if (seenDigits.has(key)) return false;
    seenDigits.add(key);
    return true;
  });

  const hasValidEmail =
    !isPlaceholderValue(settings.email) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.email.trim());

  const whatsappDigits = !isPlaceholderValue(settings.whatsapp_number)
    ? settings.whatsapp_number.replace(/\D/g, "")
    : "";
  const whatsappUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits}`
    : "";

  const hasSafeMapEmbedUrl =
    isSafeLinkUrl(settings.google_maps_embed_url) &&
    /^https?:\/\//i.test(settings.google_maps_embed_url.trim());
  const hasSafeMapLink = isSafeLinkUrl(settings.google_maps_link);

  return (
    <div className="bg-[#D5CDBE] pb-20 md:pb-0">
      <PageBanner
        title={`Contact ${settings.school_name}`}
        breadcrumb="Contact"
        subtitle="Reach out to our School Office in Khordha, Odisha for admissions, campus visits, or general enquiries."
      />

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-14 sm:px-6 lg:px-8">
        {/* Scannable Parent Helpdesk & Visiting Hours Strip */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="min-w-0 rounded-2xl border border-[#B3AA96] bg-[#EFECE4] p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#102B52]">
              <Clock className="h-4 w-4 shrink-0 text-[#9A6E1B]" aria-hidden="true" />
              <span>Visiting Hours</span>
            </div>
            <p className="mt-2 break-words text-sm font-semibold text-[#1E2A3A]">
              {settings.school_timings}
            </p>
          </div>
          <div className="min-w-0 rounded-2xl border border-[#B3AA96] bg-[#EFECE4] p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#102B52]">
              <Phone className="h-4 w-4 shrink-0 text-[#9A6E1B]" aria-hidden="true" />
              <span>Parent Helpdesk</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {hasPrimaryPhone ? (
                <a
                  href={primaryTelHref}
                  className="sps-btn inline-flex min-h-[44px] items-center text-sm font-semibold text-[#1D4F91] hover:underline"
                >
                  {settings.phone}
                </a>
              ) : (
                <p className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#1E2A3A]">
                  School Office, Khordha
                </p>
              )}
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sps-btn sps-btn-primary group inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600"
                >
                  <MessageCircle className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:scale-110" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          </div>
          <div className="min-w-0 rounded-2xl border border-[#B3AA96] bg-[#EFECE4] p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#102B52]">
              <MapPin className="h-4 w-4 shrink-0 text-[#9A6E1B]" aria-hidden="true" />
              <span>Campus Location</span>
            </div>
            <p className="mt-2 line-clamp-2 break-words [overflow-wrap:anywhere] text-sm font-semibold text-[#1E2A3A]">
              {displayAddress}
            </p>
          </div>
        </div>
        <div className="grid gap-8 lg:grid-cols-12 animate-fade-up">
          {/* Contact Details */}
          <div className="min-w-0 space-y-4 lg:col-span-5">
            <div className="space-y-5 rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <MapPin
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6E1B]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h2 className="font-heading text-sm font-bold text-[#102B52]">
                    Campus Address
                  </h2>
                  <p className="mt-1 break-words [overflow-wrap:anywhere] text-sm text-[#2B384A]">
                    {displayAddress}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6E1B]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h2 className="font-heading text-sm font-bold text-[#102B52]">
                    Office Hours
                  </h2>
                  <p className="mt-1 break-words text-sm text-[#2B384A]">
                    {settings.office_hours}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6E1B]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h2 className="font-heading text-sm font-bold text-[#102B52]">
                    Phone &amp; Helplines
                  </h2>
                  <div className="mt-1 space-y-0.5 text-sm">
                    {hasPrimaryPhone && (
                      <a
                        href={primaryTelHref}
                        className="sps-btn flex min-h-[44px] items-center font-semibold text-[#1D4F91] hover:underline"
                      >
                        {settings.phone.trim()} (Primary Office)
                      </a>
                    )}
                    {showLandline && (
                      <a
                        href={normalizeTelHref(landline)}
                        className="sps-btn flex min-h-[44px] items-center font-medium text-[#1D4F91] hover:underline"
                      >
                        {landline} (Landline)
                      </a>
                    )}
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {additionalHelplines.map((num) => (
                        <a
                          key={num}
                          href={normalizeTelHref(num)}
                          className="sps-btn inline-flex min-h-[44px] items-center font-medium text-[#1D4F91] hover:underline"
                        >
                          {num}
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6E1B]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h2 className="font-heading text-sm font-bold text-[#102B52]">
                    Email
                  </h2>
                  {hasValidEmail ? (
                    <a
                      href={`mailto:${settings.email.trim()}`}
                      className="sps-btn mt-0.5 inline-flex min-h-[44px] items-center break-all [overflow-wrap:anywhere] text-sm font-medium text-[#1D4F91] hover:underline"
                    >
                      {settings.email.trim()}
                    </a>
                  ) : (
                    <p className="mt-1 text-sm text-[#2B384A]">
                      School Office email to be updated.
                    </p>
                  )}
                </div>
              </div>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sps-btn sps-btn-primary group inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-600"
                >
                  <MessageCircle className="h-4 w-4 transition-transform duration-150 group-hover:scale-110" aria-hidden="true" />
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
                className="sps-btn sps-btn-primary group mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D9A441] px-4 py-2.5 text-xs font-bold text-[#102B52] hover:bg-[#e5b354]"
              >
                <span>Open Admission Enquiry Form</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Map Embed */}
          <div className="min-w-0 lg:col-span-7">
            <div className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-4 shadow-xs">
              {hasSafeMapEmbedUrl ? (
                <iframe
                  src={settings.google_maps_embed_url}
                  title="Sigma Public School Khordha Campus Map"
                  className="aspect-4/3 min-h-[260px] w-full flex-1 rounded-xl border-0 sm:aspect-auto sm:h-full sm:min-h-[380px]"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="flex min-h-[260px] flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#9E947E] bg-[#D4CCB9] p-6 text-center sm:min-h-[380px] sm:p-8">
                  <MapPin
                    className="h-10 w-10 text-[#102B52]/50"
                    aria-hidden="true"
                  />
                  <h2 className="mt-3 font-heading text-base font-bold text-[#1E2A3A]">
                    Campus Map Preview
                  </h2>
                  <p className="mt-1 max-w-md text-sm text-[#2B384A]">
                    Campus map details to be updated by the School Office.
                  </p>
                </div>
              )}

              {hasSafeMapLink && (
                <div className="flex flex-col gap-3 rounded-xl border border-[#DDD7CA] bg-[#D4CCB9] px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <p className="min-w-0 break-words [overflow-wrap:anywhere] text-xs font-medium text-[#2B384A]">
                    {displayAddress}
                  </p>
                  <a
                    href={settings.google_maps_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sps-btn sps-btn-primary group inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#102B52] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4F91] sm:w-auto"
                  >
                    <span>Open in Google Maps</span>
                    <ExternalLink className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <MobileQuickActionBar
        telHref={primaryTelHref}
        whatsappUrl={whatsappUrl}
        enquireHref="/admissions#admission-form"
      />
    </div>
  );
}
