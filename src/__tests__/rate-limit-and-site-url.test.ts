import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { extractTrustedClientIp } from "@/lib/rate-limit";
import { getCanonicalSiteUrl } from "@/lib/site-url";

describe("Trusted IP extraction & canonical URL checks", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prefers x-vercel-forwarded-for over client-spoofed x-forwarded-for", () => {
    const req = new NextRequest("https://example.org/api/enquiries", {
      headers: {
        "x-vercel-forwarded-for": "203.0.113.42",
        "x-forwarded-for": "198.51.100.99",
      },
    });
    expect(extractTrustedClientIp(req)).toBe("203.0.113.42");
  });

  it("rejects invalid IP syntax in forwarded headers", () => {
    vi.stubEnv("NODE_ENV", "production");
    const req = new NextRequest("https://example.org/api/enquiries", {
      headers: {
        "x-vercel-forwarded-for": "not-an-ip",
        "x-forwarded-for": "1.2.3.4",
      },
    });
    expect(extractTrustedClientIp(req)).toBe("unknown");
  });

  it("requires https:// for NEXT_PUBLIC_SITE_URL in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://insecure.example.org");
    expect(() => getCanonicalSiteUrl()).toThrow();
  });
});
