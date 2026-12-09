import "server-only";
import { createServiceRoleClient } from "./supabase/admin";
import {
  buildEnquiryAdminEmailContent,
  buildEnquiryParentEmailContent,
  deliverEmail,
  isValidEmailAddress,
  resolveAdminEmail,
  sanitizeEmailHeader,
  type EnquiryNotificationPayload,
} from "./enquiry-email";

export interface OutboxJobRow {
  id: string;
  enquiry_id: string | null;
  email_kind: "ADMIN_NOTIFICATION" | "PARENT_CONFIRMATION";
  recipient_email: string;
  subject: string;
  text_body: string;
  html_body: string;
  attempts: number;
  max_attempts: number;
}

export interface OutboxBatchResult {
  ok: boolean;
  claimed: number;
  sentCount: number;
  failedCount: number;
  deadLetterCount: number;
  updateErrorCount: number;
  claimError?: string;
}

function computeNextRetryIso(attempts: number): string {
  const backoffSeconds = Math.min(3600, Math.pow(2, Math.max(1, attempts)) * 60);
  return new Date(Date.now() + backoffSeconds * 1000).toISOString();
}

export interface OutboxJobPayload {
  email_kind: "ADMIN_NOTIFICATION" | "PARENT_CONFIRMATION";
  recipient_email: string;
  subject: string;
  text_body: string;
  html_body: string;
}

export async function buildEnquiryOutboxJobPayloads(
  payload: EnquiryNotificationPayload
): Promise<OutboxJobPayload[]> {
  const adminEmail = await resolveAdminEmail();
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://localhost:3000"
  ).replace(/\/+$/, "");

  const rows: OutboxJobPayload[] = [];

  if (adminEmail && isValidEmailAddress(adminEmail)) {
    const { subject, textBody, htmlBody } = buildEnquiryAdminEmailContent(
      payload,
      siteUrl
    );

    rows.push({
      email_kind: "ADMIN_NOTIFICATION",
      recipient_email: adminEmail,
      subject,
      text_body: textBody,
      html_body: htmlBody,
    });
  }

  if (payload.email && isValidEmailAddress(payload.email)) {
    const parentEmail = sanitizeEmailHeader(payload.email);
    const { subject, textBody, htmlBody } = buildEnquiryParentEmailContent(
      payload,
      siteUrl
    );

    rows.push({
      email_kind: "PARENT_CONFIRMATION",
      recipient_email: parentEmail,
      subject,
      text_body: textBody,
      html_body: htmlBody,
    });
  }

  return rows;
}

export async function enqueueEnquiryEmails(params: {
  enquiryId: string;
  payload: EnquiryNotificationPayload;
  deferProcessing?: boolean;
}): Promise<{ queued: boolean; immediateSent: boolean }> {
  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return { queued: false, immediateSent: false };
  }

  const jobPayloads = await buildEnquiryOutboxJobPayloads(params.payload);
  if (jobPayloads.length === 0) {
    return { queued: false, immediateSent: false };
  }

  const rows = jobPayloads.map((job) => ({
    enquiry_id: params.enquiryId,
    ...job,
    status: "PENDING" as const,
  }));

  const { error } = await supabaseAdmin
    .from("email_outbox")
    .upsert(rows, { onConflict: "enquiry_id,email_kind", ignoreDuplicates: true });

  if (error) {
    console.error("[email-outbox] enqueue_failed", { code: error.code });
    return { queued: false, immediateSent: false };
  }

  if (params.deferProcessing) {
    return { queued: true, immediateSent: false };
  }

  const result = await processEmailOutboxBatch(`req-${params.enquiryId.slice(0, 8)}`, 2);
  return { queued: true, immediateSent: result.sentCount > 0 };
}

export async function processEmailOutboxBatch(
  workerId: string,
  batchSize = 10
): Promise<OutboxBatchResult> {
  const startedAt = Date.now();
  const safeBatchSize = Math.max(1, Math.min(batchSize, 50));
  const supabaseAdmin = createServiceRoleClient();

  if (!supabaseAdmin) {
    return {
      ok: false,
      claimed: 0,
      sentCount: 0,
      failedCount: 0,
      deadLetterCount: 0,
      updateErrorCount: 0,
      claimError: "Supabase service-role client unavailable",
    };
  }

  const { data: claimedRows, error: claimErr } = await supabaseAdmin.rpc(
    "claim_email_outbox_jobs",
    {
      p_worker_id: workerId,
      p_batch_size: safeBatchSize,
      p_lease_seconds: 120,
    }
  );

  if (claimErr) {
    console.error("[email-outbox] claim_error", {
      workerId,
      code: claimErr.code,
      message: claimErr.message,
    });
    return {
      ok: false,
      claimed: 0,
      sentCount: 0,
      failedCount: 0,
      deadLetterCount: 0,
      updateErrorCount: 0,
      claimError: claimErr.message,
    };
  }

  if (!Array.isArray(claimedRows) || claimedRows.length === 0) {
    return {
      ok: true,
      claimed: 0,
      sentCount: 0,
      failedCount: 0,
      deadLetterCount: 0,
      updateErrorCount: 0,
    };
  }

  let sentCount = 0;
  let failedCount = 0;
  let deadLetterCount = 0;
  let updateErrorCount = 0;

  for (const job of claimedRows as OutboxJobRow[]) {
    const res = await deliverEmail({
      to: job.recipient_email,
      subject: job.subject,
      text: job.text_body,
      html: job.html_body,
      messageId: `<${job.id}@sigmapublicschool.local>`,
    });

    const nextPayload = res.sent
      ? {
          status: "SENT",
          sent_at: new Date().toISOString(),
          locked_until: null,
          locked_by: null,
          last_error: "",
        }
      : (() => {
          const isDead = res.permanentFailure || job.attempts >= job.max_attempts;
          if (isDead) deadLetterCount += 1;
          else failedCount += 1;
          return {
            status: isDead ? "DEAD_LETTER" : "FAILED",
            next_retry_at: isDead
              ? new Date().toISOString()
              : computeNextRetryIso(job.attempts),
            locked_until: null,
            locked_by: null,
            last_error: (res.reason || "Delivery failed").slice(0, 300),
          };
        })();

    if (res.sent) {
      sentCount += 1;
    }

    // Only the worker holding the active PROCESSING lease may update the job
    const { data: updatedRow, error: updateErr } = await supabaseAdmin
      .from("email_outbox")
      .update(nextPayload)
      .eq("id", job.id)
      .eq("status", "PROCESSING")
      .eq("locked_by", workerId)
      .select("id")
      .maybeSingle();

    if (updateErr || !updatedRow) {
      updateErrorCount += 1;
      console.error("[email-outbox] lease_update_failed", {
        workerId,
        jobId: job.id,
        code: updateErr?.code || "LEASE_LOST",
      });
    }
  }

  console.info("[email-outbox] batch_summary", {
    workerId,
    claimed: claimedRows.length,
    sentCount,
    failedCount,
    deadLetterCount,
    updateErrorCount,
    durationMs: Date.now() - startedAt,
  });

  return {
    ok: true,
    claimed: claimedRows.length,
    sentCount,
    failedCount,
    deadLetterCount,
    updateErrorCount,
  };
}
