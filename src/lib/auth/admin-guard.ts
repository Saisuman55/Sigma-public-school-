import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/admin";

export const ALL_ADMIN_ROLES = [
  "SUPER_ADMIN",
  "SCHOOL_ADMIN",
  "ADMISSION_OFFICER",
  "CONTENT_EDITOR",
  "VIEWER",
  "CMS_EDITOR",
] as const;

export type AdminRole = (typeof ALL_ADMIN_ROLES)[number];

export interface AdminAuthResult {
  ok: true;
  userId: string;
  role: AdminRole;
  aal: string;
  supabase: SupabaseClient;
}

export interface AdminAuthFailure {
  ok: false;
  reason:
    | "UNCONFIGURED"
    | "UNAUTHENTICATED"
    | "UNLINKED_OR_INACTIVE"
    | "MFA_REQUIRED"
    | "FORBIDDEN";
}

export async function verifyAdminSession(options?: {
  allowedRoles?: readonly AdminRole[];
  requireAal2?: boolean;
}): Promise<AdminAuthResult | AdminAuthFailure> {
  const requireAal2 = options?.requireAal2 ?? false;
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false, reason: "UNCONFIGURED" };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { ok: false, reason: "UNAUTHENTICATED" };
  }

  // Authorize strictly by immutable auth_user_id (never email)
  const { data: adminRow, error: adminError } = await supabase
    .from("admin_users")
    .select("id, role, is_active, auth_user_id")
    .eq("auth_user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (adminError || !adminRow) {
    return { ok: false, reason: "UNLINKED_OR_INACTIVE" };
  }

  const role = adminRow.role as AdminRole;

  const { data: aalData, error: aalError } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const currentLevel = aalError ? "aal1" : (aalData?.currentLevel ?? "aal1");

  if (requireAal2 && currentLevel !== "aal2") {
    return { ok: false, reason: "MFA_REQUIRED" };
  }

  if (options?.allowedRoles && !options.allowedRoles.includes(role)) {
    return { ok: false, reason: "FORBIDDEN" };
  }

  return {
    ok: true,
    userId: user.id,
    role,
    aal: currentLevel,
    supabase,
  };
}

export async function requireAdminPage(
  allowedRoles?: readonly AdminRole[]
): Promise<AdminAuthResult> {
  const result = await verifyAdminSession({ allowedRoles, requireAal2: false });
  if (!result.ok) {
    if (result.reason === "MFA_REQUIRED") {
      redirect("/admin/mfa");
    }
    if (result.reason === "UNLINKED_OR_INACTIVE") {
      redirect("/admin/login?error=unauthorized");
    }
    redirect("/admin/login");
  }
  return result;
}

export async function requireAdminApi(
  allowedRoles?: readonly AdminRole[]
): Promise<
  { ok: true; auth: AdminAuthResult } | { ok: false; response: NextResponse }
> {
  const result = await verifyAdminSession({ allowedRoles, requireAal2: false });
  if (!result.ok) {
    const status =
      result.reason === "UNAUTHENTICATED" || result.reason === "UNCONFIGURED"
        ? 401
        : 403;
    const message =
      result.reason === "MFA_REQUIRED"
        ? "Multi-factor authentication (AAL2) is required."
        : result.reason === "FORBIDDEN"
          ? "Insufficient administrator role permissions."
          : "Unauthorized administrator session.";
    return {
      ok: false,
      response: NextResponse.json({ error: message, code: result.reason }, { status }),
    };
  }
  return { ok: true, auth: result };
}

export async function logAdminAudit(params: {
  actorAuthUserId: string;
  actorRole: AdminRole;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
  failClosed?: boolean;
}): Promise<boolean> {
  try {
    const adminClient = createServiceRoleClient();
    if (!adminClient) {
      console.error("[admin-audit] service_role_unavailable", {
        action: params.action,
        resourceType: params.resourceType,
      });
      if (params.failClosed) {
        throw new Error("Audit logging unavailable.");
      }
      return false;
    }

    const { error } = await adminClient.from("admin_audit_logs").insert({
      actor_auth_user_id: params.actorAuthUserId,
      actor_role: params.actorRole,
      action: params.action,
      resource_type: params.resourceType,
      resource_id: params.resourceId ?? "",
      metadata: params.metadata ?? {},
    });

    if (error) {
      console.error("[admin-audit] insert_failed", {
        action: params.action,
        resourceType: params.resourceType,
        code: error.code,
        message: error.message,
      });
      if (params.failClosed) {
        throw new Error(`Audit log insert failed: ${error.code}`);
      }
      return false;
    }
    return true;
  } catch (err) {
    console.error("[admin-audit] unexpected_error", {
      action: params.action,
      resourceType: params.resourceType,
      message: err instanceof Error ? err.message : "unknown",
    });
    if (params.failClosed) {
      throw err;
    }
    return false;
  }
}
