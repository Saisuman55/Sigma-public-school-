import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireAdminApi = vi.fn();
const mockLogAdminAudit = vi.fn();
const mockStorageDownload = vi.fn();
const mockStorageUpload = vi.fn();
const mockStorageRemove = vi.fn();
const mockGetPublicUrl = vi.fn();
const mockDbSingle = vi.fn();
const mockDbSelectChain = vi.fn(() => ({ single: mockDbSingle }));
const mockDbInsert = vi.fn(() => ({ select: mockDbSelectChain }));
const mockDbUpdateEq = vi.fn(() => ({ select: mockDbSelectChain }));
const mockDbUpdate = vi.fn(() => ({ eq: mockDbUpdateEq }));
const mockDbDeleteEq = vi.fn();
const mockDbDelete = vi.fn(() => ({ eq: mockDbDeleteEq }));
const mockDbSelectEq = vi.fn(() => ({ single: mockDbSingle }));
const mockDbSelect = vi.fn(() => ({ eq: mockDbSelectEq }));

const mockStorageFrom = vi.fn(() => ({
  download: mockStorageDownload,
  upload: mockStorageUpload,
  remove: mockStorageRemove,
  getPublicUrl: mockGetPublicUrl,
}));

const mockSupabase = {
  from: vi.fn(() => ({
    insert: mockDbInsert,
    select: mockDbSelect,
    update: mockDbUpdate,
    delete: mockDbDelete,
  })),
  storage: {
    from: mockStorageFrom,
  },
};

vi.mock("@/lib/auth/admin-guard", () => ({
  requireAdminApi: (...args: unknown[]) => mockRequireAdminApi(...args),
  logAdminAudit: (...args: unknown[]) => mockLogAdminAudit(...args),
}));

import {
  DELETE as galleryDelete,
  PATCH as galleryPatch,
  POST as galleryPost,
} from "@/app/api/admin/gallery/route";

describe("/api/admin/gallery consent & storage workflow", () => {
  const validId = "11111111-1111-4111-8111-111111111111";

  beforeEach(() => {
    vi.clearAllMocks();
    mockStorageDownload.mockResolvedValue({
      data: new Blob([Buffer.from("sanitized-jpeg")]),
      error: null,
    });
    mockStorageUpload.mockResolvedValue({ error: null });
    mockStorageRemove.mockResolvedValue({ error: null });
    mockGetPublicUrl.mockReturnValue({
      data: {
        publicUrl:
          "https://example.supabase.co/storage/v1/object/public/school-media/gallery/pub.jpg",
      },
    });
    mockDbDeleteEq.mockResolvedValue({ error: null });
  });

  it("creates a PENDING private draft on POST without publishing", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: true,
      auth: {
        userId: "editor-1",
        role: "CONTENT_EDITOR",
        supabase: mockSupabase,
      },
    });
    mockDbSingle.mockResolvedValueOnce({
      data: {
        id: validId,
        title: "Science Exhibition",
        category: "ACADEMICS",
        is_published: false,
        consent_status: "PENDING",
        staged_path: "gallery/staged.jpg",
        image_url: "",
      },
      error: null,
    });

    const req = new NextRequest("https://example.org/api/admin/gallery", {
      method: "POST",
      body: JSON.stringify({
        title: "Science Exhibition",
        category: "ACADEMICS",
        stagedPath: "gallery/staged.jpg",
        caption: "Class VIII model",
      }),
    });

    const res = await galleryPost(req);
    expect(res.status).toBe(201);
    expect(mockDbInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        is_published: false,
        consent_status: "PENDING",
        image_url: "",
        approved_by: null,
      })
    );
    expect(mockLogAdminAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "CREATE_GALLERY_DRAFT" })
    );
  });

  it("blocks ordinary CONTENT_EDITOR from approving or publishing", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    });

    const req = new NextRequest("https://example.org/api/admin/gallery", {
      method: "PATCH",
      body: JSON.stringify({
        action: "APPROVE_AND_PUBLISH",
        id: validId,
        consentReference: "SPS-CONSENT-01",
        consentDate: "2026-12-01",
      }),
    });

    const res = await galleryPatch(req);
    expect(res.status).toBe(403);
  });

  it("rejects future consent dates on APPROVE_AND_PUBLISH", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: true,
      auth: {
        userId: "admin-1",
        role: "SCHOOL_ADMIN",
        supabase: mockSupabase,
      },
    });

    const req = new NextRequest("https://example.org/api/admin/gallery", {
      method: "PATCH",
      body: JSON.stringify({
        action: "APPROVE_AND_PUBLISH",
        id: validId,
        consentReference: "SPS-CONSENT-02",
        consentDate: "2099-01-01",
      }),
    });

    const res = await galleryPatch(req);
    expect(res.status).toBe(400);
  });

  it("publishes from private-staging to school-media only after verified consent & senior admin approval", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: true,
      auth: {
        userId: "admin-1",
        role: "SCHOOL_ADMIN",
        supabase: mockSupabase,
      },
    });
    mockDbSingle
      .mockResolvedValueOnce({
        data: {
          id: validId,
          consent_status: "PENDING",
          staged_path: "gallery/staged.jpg",
          storage_path: "",
          image_url: "",
        },
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          id: validId,
          consent_status: "VERIFIED",
          is_published: true,
          approved_by: "admin-1",
        },
        error: null,
      });

    const req = new NextRequest("https://example.org/api/admin/gallery", {
      method: "PATCH",
      body: JSON.stringify({
        action: "APPROVE_AND_PUBLISH",
        id: validId,
        consentReference: "SPS-CONSENT-2026-10",
        consentDate: "2026-12-01",
      }),
    });

    const res = await galleryPatch(req);
    expect(res.status).toBe(200);
    expect(mockStorageFrom).toHaveBeenCalledWith("private-staging");
    expect(mockStorageFrom).toHaveBeenCalledWith("school-media");
    expect(mockDbUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        consent_status: "VERIFIED",
        is_published: true,
        approved_by: "admin-1",
      })
    );
    expect(mockLogAdminAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "PUBLISH_GALLERY_ITEM" })
    );
  });

  it("blocks re-publishing a WITHDRAWN item with 409 Conflict", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: true,
      auth: {
        userId: "admin-1",
        role: "SCHOOL_ADMIN",
        supabase: mockSupabase,
      },
    });
    mockDbSingle.mockResolvedValueOnce({
      data: {
        id: validId,
        consent_status: "WITHDRAWN",
        staged_path: "",
        storage_path: "",
      },
      error: null,
    });

    const req = new NextRequest("https://example.org/api/admin/gallery", {
      method: "PATCH",
      body: JSON.stringify({
        action: "APPROVE_AND_PUBLISH",
        id: validId,
        consentReference: "SPS-CONSENT-2026-11",
        consentDate: "2026-12-01",
      }),
    });

    const res = await galleryPatch(req);
    expect(res.status).toBe(409);
  });

  it("rejects impossible calendar dates like 2026-02-30 on approval", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: true,
      auth: {
        userId: "admin-1",
        role: "SCHOOL_ADMIN",
        supabase: mockSupabase,
      },
    });

    const req = new NextRequest("https://example.org/api/admin/gallery", {
      method: "PATCH",
      body: JSON.stringify({
        action: "APPROVE_AND_PUBLISH",
        id: validId,
        consentReference: "SPS-CONSENT-2026-11",
        consentDate: "2026-02-30",
      }),
    });

    const res = await galleryPatch(req);
    expect(res.status).toBe(400);
  });

  it("tombstones and unpublishes DB record FIRST even if school-media deletion fails", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: true,
      auth: {
        userId: "admin-1",
        role: "SCHOOL_ADMIN",
        supabase: mockSupabase,
      },
    });
    mockDbSingle
      .mockResolvedValueOnce({
        data: {
          id: validId,
          consent_status: "VERIFIED",
          is_published: true,
          storage_path: "gallery/pub.jpg",
          image_url:
            "https://example.supabase.co/storage/v1/object/public/school-media/gallery/pub.jpg",
        },
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          id: validId,
          consent_status: "WITHDRAWN",
          is_published: false,
          storage_cleanup_pending: true,
        },
        error: null,
      });
    mockStorageRemove.mockResolvedValueOnce({
      error: { message: "storage timeout" },
    });

    const req = new NextRequest("https://example.org/api/admin/gallery", {
      method: "PATCH",
      body: JSON.stringify({
        action: "WITHDRAW_CONSENT",
        id: validId,
      }),
    });

    const res = await galleryPatch(req);
    expect(res.status).toBe(500);
    expect(mockDbUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        consent_status: "WITHDRAWN",
        is_published: false,
        storage_cleanup_pending: true,
      })
    );
    const body = await res.json();
    expect(body.storageCleanupPending).toBe(true);
  });

  it("removes public object and updates record to WITHDRAWN on consent withdrawal", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: true,
      auth: {
        userId: "admin-1",
        role: "SCHOOL_ADMIN",
        supabase: mockSupabase,
      },
    });
    mockDbSingle
      .mockResolvedValueOnce({
        data: {
          id: validId,
          consent_status: "VERIFIED",
          is_published: true,
          storage_path: "gallery/pub.jpg",
          staged_path: "",
          image_url:
            "https://example.supabase.co/storage/v1/object/public/school-media/gallery/pub.jpg",
        },
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          id: validId,
          consent_status: "WITHDRAWN",
          is_published: false,
          image_url: "",
        },
        error: null,
      });

    const req = new NextRequest("https://example.org/api/admin/gallery", {
      method: "PATCH",
      body: JSON.stringify({
        action: "WITHDRAW_CONSENT",
        id: validId,
      }),
    });

    const res = await galleryPatch(req);
    expect(res.status).toBe(200);
    expect(mockStorageRemove).toHaveBeenCalledWith(["gallery/pub.jpg"]);
    expect(mockDbUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        consent_status: "WITHDRAWN",
        is_published: false,
        image_url: "",
        storage_path: "",
      })
    );
    expect(mockLogAdminAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "WITHDRAW_GALLERY_CONSENT" })
    );
  });

  it("aborts DELETE and returns 500 if storage deletion fails", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: true,
      auth: {
        userId: "admin-1",
        role: "SCHOOL_ADMIN",
        supabase: mockSupabase,
      },
    });
    mockDbSingle.mockResolvedValueOnce({
      data: {
        id: validId,
        storage_path: "gallery/pub.jpg",
        staged_path: "",
        image_url: "",
      },
      error: null,
    });
    mockStorageRemove.mockResolvedValueOnce({
      error: { message: "bucket error" },
    });

    const req = new NextRequest(
      `https://example.org/api/admin/gallery?id=${validId}`,
      { method: "DELETE" }
    );
    const res = await galleryDelete(req);
    expect(res.status).toBe(500);
    expect(mockDbDelete).not.toHaveBeenCalled();
  });
});
