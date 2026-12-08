import type { MetadataRoute } from "next";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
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

  const now = new Date();
  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "/news" || route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1.0 : route === "/mandatory-public-disclosure" || route === "/admissions" ? 0.9 : 0.7,
  }));
}
