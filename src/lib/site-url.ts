export function getCanonicalSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (configured) {
    const parsed = new URL(configured);
    if (process.env.NODE_ENV === "production" && parsed.protocol !== "https:") {
      throw new Error(
        "NEXT_PUBLIC_SITE_URL must use https:// in production environments."
      );
    }
    return parsed.origin;
  }

  if (process.env.NODE_ENV === "production") {
    const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
    if (vercelProd) {
      return `https://${vercelProd}`;
    }
    return "https://example.invalid";
  }

  return "http://localhost:3000";
}
