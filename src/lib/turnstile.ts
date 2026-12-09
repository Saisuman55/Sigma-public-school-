import "server-only";

export async function verifyTurnstileToken(params: {
  token: string;
  remoteIp?: string;
}): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();

  if (!secret) {
    const isVercelProduction = process.env.VERCEL_ENV === "production";
    if (
      isVercelProduction ||
      (process.env.NODE_ENV === "production" &&
        process.env.REQUIRE_TURNSTILE === "true")
    ) {
      return {
        ok: false,
        error: "Bot verification service is not configured.",
      };
    }
    return { ok: true, skipped: true };
  }

  if (!params.token || params.token.trim().length < 10) {
    return {
      ok: false,
      error: "Please complete the human verification check.",
    };
  }

  try {
    const formData = new URLSearchParams();
    formData.set("secret", secret);
    formData.set("response", params.token.trim());
    if (params.remoteIp && params.remoteIp !== "unknown") {
      formData.set("remoteip", params.remoteIp);
    }

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData.toString(),
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return { ok: false, error: "Unable to verify human challenge." };
    }

    const data = (await res.json()) as { success?: boolean };
    if (!data.success) {
      return {
        ok: false,
        error: "Human verification failed. Please retry the challenge.",
      };
    }

    return { ok: true };
  } catch {
    return { ok: false, error: "Bot verification service unavailable." };
  }
}
