import "server-only";
import { isIP } from "node:net";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import type { NextRequest } from "next/server";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;

// Local development fallback ONLY (never used in production)
const devIpHits = new Map<string, number[]>();

let cachedRatelimit: Ratelimit | null | undefined;

function getUpstashRatelimit(): Ratelimit | null {
  if (cachedRatelimit !== undefined) return cachedRatelimit;

  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!url || !token) {
    cachedRatelimit = null;
    return null;
  }

  const redis = new Redis({ url, token });
  cachedRatelimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(MAX_REQUESTS, "10 m"),
    analytics: false,
    prefix: "sps_enquiry_rl",
  });
  return cachedRatelimit;
}

export function extractTrustedClientIp(request: NextRequest): string {
  // Prefer Vercel platform-provided header (cannot be spoofed by client)
  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const candidate = vercelForwarded.split(",")[0]?.trim() ?? "";
    if (isIP(candidate) !== 0) return candidate;
  }

  const realIp = request.headers.get("x-real-ip")?.trim() ?? "";
  if (realIp && isIP(realIp) !== 0) {
    return realIp;
  }

  if (process.env.NODE_ENV !== "production") {
    const forwarded = request.headers.get("x-forwarded-for");
    if (forwarded) {
      const candidate = forwarded.split(",")[0]?.trim() ?? "";
      if (isIP(candidate) !== 0) return candidate;
    }
    return "127.0.0.1";
  }

  return "unknown";
}

export async function checkEnquiryRateLimit(
  request: NextRequest
): Promise<{ allowed: boolean; unavailable?: boolean }> {
  const ip = extractTrustedClientIp(request);
  const limiter = getUpstashRatelimit();

  if (!limiter) {
    if (process.env.NODE_ENV === "production") {
      // Fail closed in production so missing Redis never silently disables abuse protection
      return { allowed: false, unavailable: true };
    }

    const now = Date.now();
    const recent = (devIpHits.get(ip) ?? []).filter((ts) => now - ts < WINDOW_MS);
    if (recent.length >= MAX_REQUESTS) {
      devIpHits.set(ip, recent);
      return { allowed: false };
    }
    recent.push(now);
    devIpHits.set(ip, recent);
    return { allowed: true };
  }

  try {
    const { success } = await limiter.limit(`enq:${ip}`);
    return { allowed: success };
  } catch {
    if (process.env.NODE_ENV === "production") {
      return { allowed: false, unavailable: true };
    }
    return { allowed: true };
  }
}
