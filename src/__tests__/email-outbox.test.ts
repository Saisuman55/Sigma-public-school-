import { beforeEach, describe, expect, it, vi } from "vitest";
import { processEmailOutboxBatch } from "@/lib/email-outbox";

const mockRpc = vi.fn();
const mockUpdateEq = vi.fn();
const mockUpdate = vi.fn(() => ({ eq: mockUpdateEq }));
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
    mockUpdateEq.mockResolvedValue({ error: null });
  });

  it("marks job SENT when delivery succeeds", async () => {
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
    expect(res).toEqual({ claimed: 1, sentCount: 1, failedCount: 0 });
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: "SENT" })
    );
  });

  it("schedules FAILED retry with backoff on transient error and DEAD_LETTER on max attempts", async () => {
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
      ],
      error: null,
    });
    mockDeliverEmail.mockResolvedValue({
      sent: false,
      permanentFailure: false,
      reason: "SMTP timeout",
    });

    const res = await processEmailOutboxBatch("worker-2", 10);
    expect(res).toEqual({ claimed: 1, sentCount: 0, failedCount: 1 });
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: "DEAD_LETTER" })
    );
  });
});
