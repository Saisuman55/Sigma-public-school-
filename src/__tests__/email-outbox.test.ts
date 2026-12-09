import { beforeEach, describe, expect, it, vi } from "vitest";
import { processEmailOutboxBatch } from "@/lib/email-outbox";

const mockRpc = vi.fn();
const mockMaybeSingle = vi.fn();
const mockSelect = vi.fn(() => ({ maybeSingle: mockMaybeSingle }));
const mockEq3 = vi.fn(() => ({ select: mockSelect }));
const mockEq2 = vi.fn(() => ({ eq: mockEq3 }));
const mockEq1 = vi.fn(() => ({ eq: mockEq2 }));
const mockUpdate = vi.fn(() => ({ eq: mockEq1 }));
const mockDeliverEmail = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  createServiceRoleClient: () => ({
    rpc: mockRpc,
    from: () => ({
      update: mockUpdate,
    }),
  }),
}));

vi.mock("@/lib/enquiry-email", () => ({
  deliverEmail: (...args: unknown[]) => mockDeliverEmail(...args),
  isValidEmailAddress: () => true,
  resolveAdminEmail: async () => "office@example.org",
  sanitizeEmailHeader: (s: string) => s,
}));

describe("Atomic email outbox processing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMaybeSingle.mockResolvedValue({ data: { id: "job-updated" }, error: null });
  });

  it("handles empty queue cleanly", async () => {
    mockRpc.mockResolvedValue({ data: [], error: null });

    const res = await processEmailOutboxBatch("worker-empty", 10);
    expect(res).toEqual({
      ok: true,
      claimed: 0,
      sentCount: 0,
      failedCount: 0,
      deadLetterCount: 0,
      updateErrorCount: 0,
    });
  });

  it("distinguishes RPC claim error from empty queue", async () => {
    mockRpc.mockResolvedValue({
      data: null,
      error: { message: "permission denied for function claim_email_outbox_jobs" },
    });

    const res = await processEmailOutboxBatch("worker-err", 10);
    expect(res.ok).toBe(false);
    expect(res.claimed).toBe(0);
    expect(res.claimError).toContain("permission denied");
  });

  it("marks job SENT when delivery succeeds and enforces lease guard", async () => {
    mockRpc.mockResolvedValue({
      data: [
        {
          id: "job-1",
          enquiry_id: "enq-1",
          email_kind: "ADMIN_NOTIFICATION",
          recipient_email: "office@example.org",
          subject: "Test",
          text_body: "Body",
          html_body: "<p>Body</p>",
          attempts: 1,
          max_attempts: 5,
        },
      ],
      error: null,
    });
    mockDeliverEmail.mockResolvedValue({ sent: true, provider: "smtp" });

    const res = await processEmailOutboxBatch("worker-1", 10);
    expect(res).toEqual({
      ok: true,
      claimed: 1,
      sentCount: 1,
      failedCount: 0,
      deadLetterCount: 0,
      updateErrorCount: 0,
    });
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: "SENT", locked_by: null, locked_until: null })
    );
    expect(mockEq1).toHaveBeenCalledWith("id", "job-1");
    expect(mockEq2).toHaveBeenCalledWith("status", "PROCESSING");
    expect(mockEq3).toHaveBeenCalledWith("locked_by", "worker-1");
  });

  it("schedules FAILED retry with backoff on transient error below max attempts", async () => {
    mockRpc.mockResolvedValue({
      data: [
        {
          id: "job-2a",
          enquiry_id: "enq-2a",
          email_kind: "PARENT_CONFIRMATION",
          recipient_email: "parent@example.org",
          subject: "Test",
          text_body: "Body",
          html_body: "<p>Body</p>",
          attempts: 2,
          max_attempts: 5,
        },
      ],
      error: null,
    });
    mockDeliverEmail.mockResolvedValue({
      sent: false,
      permanentFailure: false,
      reason: "SMTP timeout",
    });

    const res = await processEmailOutboxBatch("worker-2a", 10);
    expect(res).toEqual({
      ok: true,
      claimed: 1,
      sentCount: 0,
      failedCount: 1,
      deadLetterCount: 0,
      updateErrorCount: 0,
    });
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: "FAILED" })
    );
  });

  it("marks DEAD_LETTER on max attempts or permanent failure (e.g. Resend 403)", async () => {
    mockRpc.mockResolvedValue({
      data: [
        {
          id: "job-2",
          enquiry_id: "enq-2",
          email_kind: "PARENT_CONFIRMATION",
          recipient_email: "parent@example.org",
          subject: "Test",
          text_body: "Body",
          html_body: "<p>Body</p>",
          attempts: 5,
          max_attempts: 5,
        },
        {
          id: "job-3",
          enquiry_id: "enq-3",
          email_kind: "ADMIN_NOTIFICATION",
          recipient_email: "office@example.org",
          subject: "Test",
          text_body: "Body",
          html_body: "<p>Body</p>",
          attempts: 1,
          max_attempts: 5,
        },
      ],
      error: null,
    });
    mockDeliverEmail
      .mockResolvedValueOnce({
        sent: false,
        permanentFailure: false,
        reason: "SMTP timeout",
      })
      .mockResolvedValueOnce({
        sent: false,
        permanentFailure: true,
        reason: "Resend returned status 403",
      });

    const res = await processEmailOutboxBatch("worker-2", 10);
    expect(res).toEqual({
      ok: true,
      claimed: 2,
      sentCount: 0,
      failedCount: 0,
      deadLetterCount: 2,
      updateErrorCount: 0,
    });
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: "DEAD_LETTER" })
    );
  });

  it("records updateErrorCount when lease is lost or status update fails", async () => {
    mockRpc.mockResolvedValue({
      data: [
        {
          id: "job-4",
          enquiry_id: "enq-4",
          email_kind: "ADMIN_NOTIFICATION",
          recipient_email: "office@example.org",
          subject: "Test",
          text_body: "Body",
          html_body: "<p>Body</p>",
          attempts: 1,
          max_attempts: 5,
        },
      ],
      error: null,
    });
    mockDeliverEmail.mockResolvedValue({ sent: true, provider: "smtp" });
    mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null });

    const res = await processEmailOutboxBatch("worker-4", 10);
    expect(res).toEqual({
      ok: true,
      claimed: 1,
      sentCount: 1,
      failedCount: 0,
      deadLetterCount: 0,
      updateErrorCount: 1,
    });
  });
});
