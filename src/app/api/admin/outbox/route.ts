import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logAdminAudit, requireAdminApi } from "@/lib/auth/admin-guard";
import { processEmailOutboxBatch } from "@/lib/email-outbox";
import { createServiceRoleClient } from "@/lib/supabase/admin";

const outboxActionSchema = z
  .object({
    action: z.enum(["PROCESS_NOW", "RETRY_FAILED_AND_DEAD_LETTER"]),
  })
  .strict();

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi(["SUPER_ADMIN", "SCHOOL_ADMIN"]);
  if (!guard.ok) return guard.response;

  const { auth } = guard;
  let body: unknown = { action: "PROCESS_NOW" };
  try {
    const text = await request.text();
    if (text.trim()) body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = outboxActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid outbox action." }, { status: 400 });
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Service-role client unavailable." },
      { status: 503 }
    );
  }

  let requeuedCount = 0;
  if (parsed.data.action === "RETRY_FAILED_AND_DEAD_LETTER") {
    const { data: requeued, error: reqErr } = await supabaseAdmin
      .from("email_outbox")
      .update({
        status: "PENDING",
        attempts: 0,
        next_retry_at: new Date().toISOString(),
        locked_until: null,
        locked_by: null,
        last_error: "",
      })
      .in("status", ["FAILED", "DEAD_LETTER"])
      .select("id");

    if (reqErr) {
      console.error("[api/admin/outbox] requeue_failed", { code: reqErr.code });
      return NextResponse.json(
        { error: "Failed to requeue failed email jobs." },
        { status: 500 }
      );
    }
    requeuedCount = Array.isArray(requeued) ? requeued.length : 0;
  }

  const workerId = `admin-${randomUUID().slice(0, 8)}`;
  const result = await processEmailOutboxBatch(workerId, 20);

  await logAdminAudit({
    actorAuthUserId: auth.userId,
    actorRole: auth.role,
    action: parsed.data.action,
    resourceType: "email_outbox",
    metadata: {
      requeuedCount,
      claimed: result.claimed,
      sentCount: result.sentCount,
      failedCount: result.failedCount,
      deadLetterCount: result.deadLetterCount,
    },
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.claimError || "Failed to process outbox.", ...result },
      { status: 500 }
    );
  }

  return NextResponse.json({ requeuedCount, ...result });
}
