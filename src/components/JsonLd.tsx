import type { SchoolSettings } from "@/lib/types";
import { getCanonicalSiteUrl } from "@/lib/site-url";
import {
  formatDisplayAddress,
  isPlaceholderValue,
  isSafeLinkUrl,
  normalizeTelHref,
} from "@/lib/utils";

export function JsonLd({ settings }: { settings: SchoolSettings }) {
  const siteUrl = getCanonicalSiteUrl();

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "School",
    name: settings.school_name,
    url: siteUrl,
    foundingDate: String(settings.established_year || 1994),
    description:
      "Sigma Public School in Khordha, Odisha, India (Est. 1994) offering education from Pre-Nursery to Class X.",
    address: {
      "@type": "PostalAddress",
      streetAddress: formatDisplayAddress(settings.address_line),
      addressLocality: "Khordha",
      addressRegion: "Odisha",
      addressCountry: "IN",
    },
  };

  if (isSafeLinkUrl(settings.logo_url)) {
    try {
      schema.logo = new URL(settings.logo_url.trim(), siteUrl).toString();
    } catch {
      // Omit invalid logo URL
    }
  }
  if (
    !isPlaceholderValue(settings.phone) &&
    normalizeTelHref(settings.phone) !== ""
  ) {
    schema.telephone = settings.phone.trim();
  }
  if (
    !isPlaceholderValue(settings.email) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.email.trim())
  ) {
    schema.email = settings.email.trim();
  }

  const safeJsonLd = JSON.stringify(schema)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJsonLd }}
    />
  );
}
