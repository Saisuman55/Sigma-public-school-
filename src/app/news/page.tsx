import type { Metadata } from "next";
import { NewsClient } from "@/components/NewsClient";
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
      <section className="bg-[#102B52] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#D9A441]">
            Official Updates
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">
            News, Notices &amp; Events
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
            Stay informed with official announcements, circulars, and upcoming
            school events.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <NewsClient items={items} />
      </div>
    </div>
  );
}
