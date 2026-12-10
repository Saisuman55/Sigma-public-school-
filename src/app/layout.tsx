import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import { Footer } from "@/components/Footer";
import { FloatingQuickActions } from "@/components/FloatingQuickActions";
import { Header } from "@/components/Header";
import { JsonLd } from "@/components/JsonLd";
import { ScrollToTopButton } from "@/components/ScrollToTopButton";
import { getSchoolSettings } from "@/lib/data";
import { getCanonicalSiteUrl } from "@/lib/site-url";
import "./globals.css";

const siteUrl = getCanonicalSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Sigma Public School | Khordha, Odisha • Est. 1994",
    template: "%s | Sigma Public School, Khordha",
  },
  description:
    "Official website of Sigma Public School, Khordha, Odisha (Est. 1994). Offering holistic education from Pre-Nursery to Class X.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Sigma Public School",
    title: "Sigma Public School | Khordha, Odisha • Est. 1994",
    description:
      "Official website of Sigma Public School, Khordha, Odisha. Foundational, Preparatory, Middle & Secondary education (Pre-Nursery to Class X).",
    images: [
      {
        url: "/school-assets/logo.jpg",
        alt: "Sigma Public School, Khordha",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Sigma Public School | Khordha, Odisha • Est. 1994",
    description:
      "Official website of Sigma Public School, Khordha, Odisha. Foundational, Preparatory, Middle & Secondary education (Pre-Nursery to Class X).",
    images: ["/school-assets/logo.jpg"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSchoolSettings();

  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#D5CDBE] text-[#2B384A]">
        <JsonLd settings={settings} />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#102B52] focus:px-4 focus:py-2 focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>
        <Header settings={settings} />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer settings={settings} />
        <FloatingQuickActions whatsappNumber={settings.whatsapp_number} />
        <ScrollToTopButton />
      </body>
    </html>
  );
}
