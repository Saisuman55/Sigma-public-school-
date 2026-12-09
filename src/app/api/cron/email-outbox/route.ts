import { randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { processEmailOutboxBatch } from "@/lib/email-outbox";

function isAuthorizedCronRequest(request: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) return false;

  const authHeader = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${cronSecret}`;

  const a = Buffer.from(authHeader, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const workerId = `cron-${randomUUID().slice(0, 8)}`;
  const summary = await processEmailOutboxBatch(workerId, 10);

  if (!summary.ok) {
    return NextResponse.json(
      {
        error: "Outbox job claim failed.",
        workerId,
        ...summary,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    workerId,
    ...summary,
  });
}
