import { NextRequest, NextResponse } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockProcessEmailOutboxBatch = vi.fn();
const mockRequireAdminApi = vi.fn();
const mockLogAdminAudit = vi.fn();
const mockStorageUpload = vi.fn();
const mockStorageRemove = vi.fn();
const mockGetPublicUrl = vi.fn();
const mockStorageFrom = vi.fn(() => ({
  upload: mockStorageUpload,
  remove: mockStorageRemove,
  getPublicUrl: mockGetPublicUrl,
}));

vi.mock("@/lib/email-outbox", () => ({
  processEmailOutboxBatch: (...args: unknown[]) =>
    mockProcessEmailOutboxBatch(...args),
}));

vi.mock("@/lib/auth/admin-guard", () => ({
  requireAdminApi: (...args: unknown[]) => mockRequireAdminApi(...args),
  logAdminAudit: (...args: unknown[]) => mockLogAdminAudit(...args),
}));

vi.mock("@/lib/media-security", () => ({
  MAX_PDF_BYTES: 10 * 1024 * 1024,
  isValidPdfSignature: () => true,
  sanitizeAndReencodeImage: vi.fn(async () => ({
    buffer: Buffer.from("clean-jpeg"),
    extension: "jpg",
    contentType: "image/jpeg",
    width: 800,
    height: 600,
  })),
}));

import { GET as cronGet } from "@/app/api/cron/email-outbox/route";
import {
  DELETE as mediaDelete,
  POST as mediaPost,
} from "@/app/api/admin/media/route";

describe("/api/cron/email-outbox", () => {
  const originalCronSecret = process.env.CRON_SECRET;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CRON_SECRET = "super-secret-cron-token";
  });

  afterEach(() => {
    if (originalCronSecret === undefined) {
      delete process.env.CRON_SECRET;
    } else {
      process.env.CRON_SECRET = originalCronSecret;
    }
  });

  it("returns 401 when Authorization header is missing or invalid", async () => {
    const reqNoHeader = new NextRequest(
      "https://example.org/api/cron/email-outbox"
    );
    const res1 = await cronGet(reqNoHeader);
    expect(res1.status).toBe(401);

    const reqWrong = new NextRequest(
      "https://example.org/api/cron/email-outbox",
      {
        headers: { authorization: "Bearer wrong-secret" },
      }
    );
    const res2 = await cronGet(reqWrong);
    expect(res2.status).toBe(401);
    expect(mockProcessEmailOutboxBatch).not.toHaveBeenCalled();
  });

  it("returns 200 with summary when CRON_SECRET matches", async () => {
    mockProcessEmailOutboxBatch.mockResolvedValue({
      ok: true,
      claimed: 2,
      sentCount: 2,
      failedCount: 0,
      deadLetterCount: 0,
      updateErrorCount: 0,
    });

    const req = new NextRequest("https://example.org/api/cron/email-outbox", {
      headers: { authorization: "Bearer super-secret-cron-token" },
    });
    const res = await cronGet(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.sentCount).toBe(2);
  });

  it("returns 500 when outbox claim fails", async () => {
    mockProcessEmailOutboxBatch.mockResolvedValue({
      ok: false,
      claimed: 0,
      sentCount: 0,
      failedCount: 0,
      deadLetterCount: 0,
      updateErrorCount: 0,
      claimError: "permission denied",
    });

    const req = new NextRequest("https://example.org/api/cron/email-outbox", {
      headers: { authorization: "Bearer super-secret-cron-token" },
    });
    const res = await cronGet(req);
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.claimError).toContain("permission denied");
  });

  it("handles concurrent cron invocations with distinct workerIds", async () => {
    mockProcessEmailOutboxBatch.mockResolvedValue({
      ok: true,
      claimed: 1,
      sentCount: 1,
      failedCount: 0,
      deadLetterCount: 0,
      updateErrorCount: 0,
    });

    const req1 = new NextRequest("https://example.org/api/cron/email-outbox", {
      headers: { authorization: "Bearer super-secret-cron-token" },
    });
    const req2 = new NextRequest("https://example.org/api/cron/email-outbox", {
      headers: { authorization: "Bearer super-secret-cron-token" },
    });

    const [res1, res2] = await Promise.all([cronGet(req1), cronGet(req2)]);
    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    const [b1, b2] = await Promise.all([res1.json(), res2.json()]);
    expect(b1.workerId).not.toBe(b2.workerId);
    expect(mockProcessEmailOutboxBatch).toHaveBeenCalledTimes(2);
  });
});

describe("/api/admin/media", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockStorageUpload.mockResolvedValue({ error: null });
    mockStorageRemove.mockResolvedValue({ error: null });
    mockGetPublicUrl.mockReturnValue({
      data: { publicUrl: "https://example.supabase.co/storage/v1/object/public/school-media/test.jpg" },
    });
  });

  it("returns 401 when requireAdminApi rejects unauthenticated request", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const req = new NextRequest("https://example.org/api/admin/media", {
      method: "POST",
    });
    const res = await mediaPost(req);
    expect(res.status).toBe(401);
  });

  it("stages PDF in private-staging by default when publishNow is omitted", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: true,
      auth: {
        userId: "admin-1",
        role: "CONTENT_EDITOR",
        supabase: { storage: { from: mockStorageFrom } },
      },
    });

    const formData = new FormData();
    formData.append(
      "file",
      new File([Buffer.from("%PDF-1.4\n%test")], "disclosure.pdf", {
        type: "application/pdf",
      })
    );
    formData.append("kind", "pdf");
    formData.append("folder", "disclosures");

    const req = new NextRequest("https://example.org/api/admin/media", {
      method: "POST",
      body: formData,
    });

    const res = await mediaPost(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.stagedPath).toMatch(/^disclosures\/.+\.pdf$/);
    expect(body.url).toBeUndefined();
    expect(mockStorageFrom).toHaveBeenCalledWith("private-staging");
    expect(mockStorageFrom).not.toHaveBeenCalledWith("public-disclosures");
    expect(mockLogAdminAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "STAGE_PDF" })
    );
  });

  it("forces gallery images into private-staging even when publishNow=true is supplied", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: true,
      auth: {
        userId: "admin-1",
        role: "SCHOOL_ADMIN",
        supabase: { storage: { from: mockStorageFrom } },
      },
    });

    const formData = new FormData();
    formData.append(
      "file",
      new File([Buffer.from("jpeg-bytes")], "student-event.jpg", {
        type: "image/jpeg",
      })
    );
    formData.append("kind", "image");
    formData.append("folder", "gallery");
    formData.append("publishNow", "true");

    const req = new NextRequest("https://example.org/api/admin/media", {
      method: "POST",
      body: formData,
    });

    const res = await mediaPost(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.stagedPath).toMatch(/^gallery\/.+\.jpg$/);
    expect(body.requiresConsentApproval).toBe(true);
    expect(body.url).toBeUndefined();
    expect(mockStorageFrom).toHaveBeenCalledWith("private-staging");
    expect(mockStorageFrom).not.toHaveBeenCalledWith("school-media");
  });

  it("rejects invalid bucket or path traversal on DELETE", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: true,
      auth: {
        userId: "admin-1",
        role: "SCHOOL_ADMIN",
        supabase: { storage: { from: mockStorageFrom } },
      },
    });

    const reqBadBucket = new NextRequest(
      "https://example.org/api/admin/media?bucket=unknown&path=gallery/a.jpg",
      { method: "DELETE" }
    );
    expect((await mediaDelete(reqBadBucket)).status).toBe(400);

    const reqTraversal = new NextRequest(
      "https://example.org/api/admin/media?bucket=school-media&path=../secret.jpg",
      { method: "DELETE" }
    );
    expect((await mediaDelete(reqTraversal)).status).toBe(400);
  });

  it("blocks generic DELETE on school-media/gallery/* and restricts public bucket DELETE to senior admins", async () => {
    mockRequireAdminApi.mockResolvedValueOnce({
      ok: true,
      auth: {
        userId: "editor-1",
        role: "CONTENT_EDITOR",
        supabase: { storage: { from: mockStorageFrom } },
      },
    });

    const reqEditorPublic = new NextRequest(
      "https://example.org/api/admin/media?bucket=public-disclosures&path=disclosures/doc.pdf",
      { method: "DELETE" }
    );
    expect((await mediaDelete(reqEditorPublic)).status).toBe(403);

    mockRequireAdminApi.mockResolvedValueOnce({
      ok: true,
      auth: {
        userId: "admin-1",
        role: "SCHOOL_ADMIN",
        supabase: { storage: { from: mockStorageFrom } },
      },
    });

    const reqAdminGallery = new NextRequest(
      "https://example.org/api/admin/media?bucket=school-media&path=gallery/test.jpg",
      { method: "DELETE" }
    );
    expect((await mediaDelete(reqAdminGallery)).status).toBe(403);
    expect(mockStorageRemove).not.toHaveBeenCalled();
  });

  it("deletes non-gallery branding object and logs audit event on valid senior-admin DELETE", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: true,
      auth: {
        userId: "admin-1",
        role: "SCHOOL_ADMIN",
        supabase: { storage: { from: mockStorageFrom } },
      },
    });

    const req = new NextRequest(
      "https://example.org/api/admin/media?bucket=school-media&path=branding/logo-old.jpg",
      { method: "DELETE" }
    );
    const res = await mediaDelete(req);
    expect(res.status).toBe(200);
    expect(mockStorageFrom).toHaveBeenCalledWith("school-media");
    expect(mockStorageRemove).toHaveBeenCalledWith(["branding/logo-old.jpg"]);
    expect(mockLogAdminAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "DELETE_MEDIA",
        resourceId: "school-media/branding/logo-old.jpg",
      })
    );
  });
});
