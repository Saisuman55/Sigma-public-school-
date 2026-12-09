import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireAdminApi, verifyAdminSession } from "@/lib/auth/admin-guard";

const mockGetUser = vi.fn();
const mockGetAal = vi.fn();
const mockMaybeSingle = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
      mfa: {
        getAuthenticatorAssuranceLevel: mockGetAal,
      },
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: mockMaybeSingle,
          }),
        }),
      }),
    }),
  })),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createServiceRoleClient: vi.fn(() => null),
}));

describe("Admin auth & MFA (AAL2) guard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("denies anonymous / expired session with UNAUTHENTICATED (401)", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });
    const res = await requireAdminApi();
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.response.status).toBe(401);
  });

  it("denies ordinary or inactive user not linked in active admin_users", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-123" } },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });

    const res = await verifyAdminSession();
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("UNLINKED_OR_INACTIVE");
  });

  it("blocks AAL1 allowlisted admin from CMS APIs with MFA_REQUIRED (403)", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "admin-uid-1" } },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({
      data: { id: "row-1", role: "SCHOOL_ADMIN", is_active: true, auth_user_id: "admin-uid-1" },
      error: null,
    });
    mockGetAal.mockResolvedValue({ data: { currentLevel: "aal1" }, error: null });

    const res = await requireAdminApi(["SCHOOL_ADMIN"]);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.response.status).toBe(403);
  });

  it("allows AAL2 admin with matching role and blocks mismatched role", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "admin-uid-1" } },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({
      data: { id: "row-1", role: "VIEWER", is_active: true, auth_user_id: "admin-uid-1" },
      error: null,
    });
    mockGetAal.mockResolvedValue({ data: { currentLevel: "aal2" }, error: null });

    const allowed = await requireAdminApi(["VIEWER", "SCHOOL_ADMIN"]);
    expect(allowed.ok).toBe(true);

    const forbidden = await requireAdminApi(["SUPER_ADMIN"]);
    expect(forbidden.ok).toBe(false);
    if (!forbidden.ok) expect(forbidden.response.status).toBe(403);
  });
});
