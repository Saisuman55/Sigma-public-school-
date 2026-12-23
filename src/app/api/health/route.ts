import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const checkedAt = new Date().toISOString();
  let database: "ok" | "degraded" | "unconfigured" = "unconfigured";

  const supabaseAdmin = createServiceRoleClient();
  if (supabaseAdmin) {
    try {
      const { error } = await supabaseAdmin
        .from("school_settings")
        .select("id")
        .limit(1);
      database = error ? "degraded" : "ok";
    } catch {
      database = "degraded";
    }
  }

  const healthy = database === "ok";

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      checkedAt,
      checks: {
        database,
        turnstileConfigured: Boolean(
          process.env.TURNSTILE_SECRET_KEY?.trim() &&
            process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()
        ),
        rateLimitConfigured: Boolean(
          process.env.UPSTASH_REDIS_REST_URL?.trim() &&
            process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
        ),
        emailConfigured: Boolean(
          process.env.RESEND_API_KEY?.trim() || process.env.SMTP_HOST?.trim()
        ),
      },
    },
    {
      status: healthy ? 200 : 503,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
