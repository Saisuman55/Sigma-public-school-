import type { Metadata } from "next";
import { GalleryClient } from "@/components/GalleryClient";
import { getPublishedGallery } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Campus Gallery",
  description:
    "View photographs of Sigma Public School, Khordha — campus, academics, sports, and school events.",
};

export default async function GalleryPage() {
  const items = await getPublishedGallery();

  return (
    <div className="bg-white">
      <section className="bg-[#102B52] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#D9A441]">
            Life on Campus
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">
            Campus Gallery
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
            Moments from classrooms, laboratories, sports days, and school
            celebrations at Sigma Public School, Khordha.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <GalleryClient items={items} />
      </div>
    </div>
  );
}
