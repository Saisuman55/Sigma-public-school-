import type { MetadataRoute } from "next";
import { getSchoolSettings } from "@/lib/data";
import { getCanonicalSiteUrl } from "@/lib/site-url";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const FALLBACK_LAST_MODIFIED = new Date("2026-12-09T00:00:00.000Z");

function parseValidDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getCanonicalSiteUrl();
  let settingsUpdatedAt: Date | null = null;
  let noticesUpdatedAt: Date | null = null;

  try {
    const settings = await getSchoolSettings();
    settingsUpdatedAt = parseValidDate(settings.updated_at);
  } catch {
    settingsUpdatedAt = null;
  }

  try {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("notices_events")
        .select("updated_at")
        .eq("is_published", true)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      noticesUpdatedAt = parseValidDate(
        (data as { updated_at?: string } | null)?.updated_at
      );
    }
  } catch {
    noticesUpdatedAt = null;
  }

  const defaultLastModified = settingsUpdatedAt ?? FALLBACK_LAST_MODIFIED;
  const newsLastModified =
    noticesUpdatedAt && settingsUpdatedAt
      ? noticesUpdatedAt > settingsUpdatedAt
        ? noticesUpdatedAt
        : settingsUpdatedAt
      : noticesUpdatedAt ?? defaultLastModified;

  const routes = [
    "",
    "/about",
    "/academics",
    "/mandatory-public-disclosure",
    "/facilities",
    "/activities",
    "/gallery",
    "/news",
    "/admissions",
    "/admissions/enquiry",
    "/admissions/apply",
    "/admissions/status",
    "/rte-admissions",
    "/calendar",
    "/contact",
    "/privacy-policy",
    "/terms",
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified:
      route === "/news" || route === "" ? newsLastModified : defaultLastModified,
    changeFrequency: route === "/news" || route === "" ? "weekly" : "monthly",
    priority:
      route === ""
        ? 1.0
        : route === "/mandatory-public-disclosure" || route === "/admissions"
          ? 0.9
          : 0.7,
  }));
}
