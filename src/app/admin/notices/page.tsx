import { AdminNoticesClient } from "@/components/AdminNoticesClient";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { GalleryItem, NoticeEvent } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminNoticesPage() {
  const supabase = await createServerSupabaseClient();
  let notices: NoticeEvent[] = [];
  let gallery: GalleryItem[] = [];

  if (supabase) {
    const [nRes, gRes] = await Promise.all([
      supabase
        .from("notices_events")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("gallery_items")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    if (nRes.data) notices = nRes.data as NoticeEvent[];
    if (gRes.data) gallery = gRes.data as GalleryItem[];
  }

  return (
    <AdminNoticesClient initialNotices={notices} initialGallery={gallery} />
  );
}
