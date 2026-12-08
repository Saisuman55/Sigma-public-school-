import {
  FALLBACK_DISCLOSURE_INFO,
  FALLBACK_GALLERY,
  FALLBACK_NOTICES,
  FALLBACK_SCHOOL_SETTINGS,
} from "./fallback-data";
import { createServerSupabaseClient } from "./supabase/server";
import type {
  DisclosureInfo,
  GalleryItem,
  NoticeEvent,
  SchoolSettings,
} from "./types";

export async function getSchoolSettings(): Promise<SchoolSettings> {
  try {
    const supabase = await createServerSupabaseClient();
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
}

export async function getDisclosureInfo(): Promise<DisclosureInfo> {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return FALLBACK_DISCLOSURE_INFO;

    const { data, error } = await supabase
      .from("disclosure_info")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) return FALLBACK_DISCLOSURE_INFO;
    return {
      ...FALLBACK_DISCLOSURE_INFO,
      ...data,
      section_b_documents: Array.isArray(data.section_b_documents)
        ? data.section_b_documents
        : FALLBACK_DISCLOSURE_INFO.section_b_documents,
      class_x_results: Array.isArray(data.class_x_results)
        ? data.class_x_results
        : FALLBACK_DISCLOSURE_INFO.class_x_results,
    };
  } catch {
    return FALLBACK_DISCLOSURE_INFO;
  }
}

export async function getPublishedNotices(limit?: number): Promise<NoticeEvent[]> {
  try {
    const supabase = await createServerSupabaseClient();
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

export async function getPublishedGallery(limit?: number): Promise<GalleryItem[]> {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return limit ? FALLBACK_GALLERY.slice(0, limit) : FALLBACK_GALLERY;
    }

    let query = supabase
      .from("gallery_items")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (limit) {
      query = query.limit(limit);
    }

    const { data, error } = await query;
    if (error || !data) return FALLBACK_GALLERY;
    return data as GalleryItem[];
  } catch {
    return FALLBACK_GALLERY;
  }
}
