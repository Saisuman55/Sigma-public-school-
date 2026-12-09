import type { MetadataRoute } from "next";
import { getCanonicalSiteUrl } from "@/lib/site-url";

const LAST_VERIFIED_UPDATE = new Date("2026-12-09T00:00:00.000Z");

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getCanonicalSiteUrl();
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
    "/contact",
    "/privacy-policy",
    "/terms",
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: LAST_VERIFIED_UPDATE,
    changeFrequency: route === "/news" || route === "" ? "weekly" : "monthly",
    priority:
      route === ""
        ? 1.0
        : route === "/mandatory-public-disclosure" || route === "/admissions"
          ? 0.9
          : 0.7,
  }));
}
