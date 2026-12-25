import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockRequireAdminApi = vi.fn();
const mockLogAdminAudit = vi.fn();

vi.mock("@/lib/auth/admin-guard", () => ({
  requireAdminApi: (...args: unknown[]) => mockRequireAdminApi(...args),
  logAdminAudit: (...args: unknown[]) => mockLogAdminAudit(...args),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createServiceRoleClient: () => ({}),
}));

describe("Security audit regression checks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects invalid storage path patterns on media DELETE", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: true,
      auth: {
        userId: "admin-1",
        role: "SUPER_ADMIN",
        supabase: {
          storage: {
            from: () => ({ remove: vi.fn(async () => ({ error: null })) }),
          },
        },
      },
    });
    const { DELETE } = await import("@/app/api/admin/media/route");

    for (const badPath of [
      "//gallery/test.jpg",
      "./gallery/test.jpg",
      "gallery/sub/test.jpg",
      "other/test.jpg",
      "branding/test\\evil.jpg",
    ]) {
      const req = new NextRequest(
        `http://localhost:3000/api/admin/media?bucket=school-media&path=${encodeURIComponent(badPath)}`,
        { method: "DELETE" }
      );
      const res = await DELETE(req);
      expect(res.status, `Expected 400 for ${badPath}`).toBe(400);
    }
  });

  it("rejects invalid status query param on admin enquiries GET", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: true,
      auth: {
        userId: "admin-1",
        role: "SUPER_ADMIN",
        supabase: {},
      },
    });
    const { GET } = await import("@/app/api/admin/enquiries/route");
    const req = new NextRequest(
      "http://localhost:3000/api/admin/enquiries?status=INVALID_ENUM"
    );
    const res = await GET(req);
    expect(res.status).toBe(400);
  });

  it("rejects short admin password (<10 chars) and accepts ADMISSION_OFFICER enum", async () => {
    mockRequireAdminApi.mockResolvedValue({
      ok: true,
      auth: { userId: "admin-1", role: "SUPER_ADMIN" },
    });
    const { POST } = await import("@/app/api/admin/users/route");
    const res = await POST(
      new NextRequest("http://localhost:3000/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "officer@example.com",
          fullName: "Admission Officer",
          role: "ADMISSION_OFFICER",
          password: "short",
        }),
      })
    );
    expect(res.status).toBe(400);
    const data = (await res.json()) as { error?: string };
    expect(data.error).toMatch(/10 characters/i);
  });

  it("escapes script-closing tags inside JsonLd output", async () => {
    const React = await import("react");
    vi.stubGlobal("React", React);
    const { JsonLd } = await import("@/components/JsonLd");
    const element = JsonLd({
      settings: {
        id: 1,
        school_name: "Sigma </script><script>alert(1)</script>",
        tagline: "",
        established_year: 1994,
        classes_offered: "Pre-Nursery to Class X",
        location_label: "Khordha",
        address_line: "Khordha",
        phone: "",
        whatsapp_number: "",
        email: "",
        office_hours: "",
        map_embed_url: "",
        admissions_open: true,
        erp_portal_url: "",
        erp_label: "",
        app_link_url: "",
        app_link_label: "",
        logo_url: "",
        hero_banner_url: "",
        updated_at: "",
      } as never,
    });
    const html = (element.props as { dangerouslySetInnerHTML: { __html: string } })
      .dangerouslySetInnerHTML.__html;
    expect(html).not.toContain("</script>");
    expect(html).toContain("\\u003c/script>");
  });
});
