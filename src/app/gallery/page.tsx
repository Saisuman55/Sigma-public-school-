import type { Metadata } from "next";
import { GalleryClient } from "@/components/GalleryClient";
import { PageBanner } from "@/components/PageBanner";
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
      <PageBanner
        eyebrow="Life on Campus"
        title="Campus Gallery"
        breadcrumb="Gallery"
        subtitle="Moments from classrooms, laboratories, sports days, and school celebrations at Sigma Public School, Khordha."
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <GalleryClient items={items} />
      </div>
    </div>
  );
}
