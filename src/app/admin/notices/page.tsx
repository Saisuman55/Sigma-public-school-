import { AdminNoticesClient } from "@/components/AdminNoticesClient";
import { requireAdminPage } from "@/lib/auth/admin-guard";
import type { GalleryItem, NoticeEvent } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminNoticesPage() {
  const { supabase } = await requireAdminPage([
    "SUPER_ADMIN",
    "SCHOOL_ADMIN",
    "CONTENT_EDITOR",
    "CMS_EDITOR",
    "VIEWER",
  ]);

  let notices: NoticeEvent[] = [];
  let gallery: GalleryItem[] = [];

  const [nRes, gRes] = await Promise.all([
    supabase
      .from("notices_events")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("gallery_items")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  if (nRes.data) notices = nRes.data as NoticeEvent[];
  if (gRes.data) gallery = gRes.data as GalleryItem[];

  return (
    <AdminNoticesClient initialNotices={notices} initialGallery={gallery} />
  );
}
