import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  FALLBACK_DISCLOSURE_INFO,
  FALLBACK_GALLERY,
  FALLBACK_NOTICES,
  FALLBACK_SCHOOL_SETTINGS,
} from "./fallback-data";
import type {
  DisclosureDocumentRow,
  DisclosureInfo,
  GalleryItem,
  NoticeEvent,
  SchoolSettings,
} from "./types";

function createPublicSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export const getSchoolSettings = cache(async (): Promise<SchoolSettings> => {
  try {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return FALLBACK_SCHOOL_SETTINGS;

    const { data, error } = await supabase
      .from("school_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) return FALLBACK_SCHOOL_SETTINGS;
    return { ...FALLBACK_SCHOOL_SETTINGS, ...data };
  } catch {
    return FALLBACK_SCHOOL_SETTINGS;
  }
});

export const getDisclosureInfo = cache(async (): Promise<DisclosureInfo> => {
  try {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return FALLBACK_DISCLOSURE_INFO;

    const { data, error } = await supabase
      .from("disclosure_info")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) return FALLBACK_DISCLOSURE_INFO;

    const fallbackByKey = new Map(
      FALLBACK_DISCLOSURE_INFO.section_b_documents.map((doc) => [doc.key, doc])
    );

    const sectionBDocuments: DisclosureDocumentRow[] =
      Array.isArray(data.section_b_documents) &&
      data.section_b_documents.length > 0
        ? data.section_b_documents.map((doc: DisclosureDocumentRow) => {
            const fallbackDoc = doc?.key
              ? fallbackByKey.get(doc.key)
              : undefined;
            const authority =
              typeof doc?.issuing_authority === "string" &&
              doc.issuing_authority.trim() !== ""
                ? doc.issuing_authority
                : fallbackDoc?.issuing_authority;

            return {
              ...fallbackDoc,
              ...doc,
              issuing_authority: authority,
            };
          })
        : FALLBACK_DISCLOSURE_INFO.section_b_documents;

    return {
      ...FALLBACK_DISCLOSURE_INFO,
      ...data,
      section_b_documents: sectionBDocuments,
      class_x_results: Array.isArray(data.class_x_results)
        ? data.class_x_results
        : FALLBACK_DISCLOSURE_INFO.class_x_results,
    };
  } catch {
    return FALLBACK_DISCLOSURE_INFO;
  }
});

export const getPublishedNotices = cache(
  async (limit?: number): Promise<NoticeEvent[]> => {
    try {
      const supabase = createPublicSupabaseClient();
      if (!supabase) {
        return limit ? FALLBACK_NOTICES.slice(0, limit) : FALLBACK_NOTICES;
      }

      let query = supabase
        .from("notices_events")
        .select("*")
        .eq("is_published", true)
        .order("is_urgent", { ascending: false })
        .order("created_at", { ascending: false });

      if (limit) {
        query = query.limit(limit);
      }

      const { data, error } = await query;
      if (error || !data || data.length === 0) {
        return limit ? FALLBACK_NOTICES.slice(0, limit) : FALLBACK_NOTICES;
      }

      return data as NoticeEvent[];
    } catch {
      return limit ? FALLBACK_NOTICES.slice(0, limit) : FALLBACK_NOTICES;
    }
  }
);

export const getPublishedGallery = cache(
  async (limit?: number): Promise<GalleryItem[]> => {
    const fallback = limit
      ? FALLBACK_GALLERY.slice(0, limit)
      : FALLBACK_GALLERY;

    try {
      const supabase = createPublicSupabaseClient();
      if (!supabase) {
        return fallback;
      }

      let query = supabase
        .from("gallery_items")
        .select("*")
        .eq("is_published", true)
        .eq("consent_status", "VERIFIED")
        .not("approved_by", "is", null)
        .not("approved_at", "is", null)
        .order("created_at", { ascending: false });

      if (limit) {
        query = query.limit(limit);
      }

      const { data, error } = await query;
      if (error || !data || data.length === 0) {
        return fallback;
      }

      const items = data as GalleryItem[];
      return limit ? items.slice(0, limit) : items;
    } catch {
      return fallback;
    }
  }
);
