import type { Metadata } from "next";
import { NewsClient } from "@/components/NewsClient";
import { PageBanner } from "@/components/PageBanner";
import { getPublishedNotices } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "News, Notices & Events",
  description:
    "Latest official school notices, circulars, and upcoming events at Sigma Public School, Khordha.",
};

export default async function NewsPage() {
  const items = await getPublishedNotices();

  return (
    <div className="bg-white">
      <PageBanner
        eyebrow="Official Updates"
        title="News, Notices & Events"
        breadcrumb="News & Notices"
        subtitle="Stay informed with official announcements, circulars, and upcoming school events."
      />

      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <NewsClient items={items} />
      </div>
    </div>
  );
}
