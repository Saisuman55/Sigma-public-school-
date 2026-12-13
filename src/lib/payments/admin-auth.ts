import "server-only";
import { NextResponse } from "next/server";
import { verifyAdminSession, type AdminAuthResult, type AdminRole } from "@/lib/auth/admin-guard";

export const PAYMENT_VIEW_ROLES: readonly AdminRole[] = [
  "SUPER_ADMIN",
  "SCHOOL_ADMIN",
  "ADMISSION_OFFICER",
];

export const PAYMENT_ADMIN_ROLES: readonly AdminRole[] = [
  "SUPER_ADMIN",
  "SCHOOL_ADMIN",
];

export async function requireStrictPaymentPage(
  allowedRoles: readonly AdminRole[] = PAYMENT_VIEW_ROLES
): Promise<
  | { ok: true; auth: AdminAuthResult }
  | { ok: false; redirectTo: string }
> {
  const result = await verifyAdminSession({
    allowedRoles,
    requireAal2: false,
  });

  if (!result.ok) {
    if (result.reason === "MFA_REQUIRED") {
      return { ok: false, redirectTo: "/admin/mfa" };
    }
    if (result.reason === "FORBIDDEN") {
      return { ok: false, redirectTo: "/admin" };
    }
    return { ok: false, redirectTo: "/admin/login" };
  }

  return { ok: true, auth: result };
}

export async function requireStrictPaymentApi(
  allowedRoles: readonly AdminRole[] = PAYMENT_ADMIN_ROLES
): Promise<
  { ok: true; auth: AdminAuthResult } | { ok: false; response: NextResponse }
> {
  const result = await verifyAdminSession({
    allowedRoles,
    requireAal2: false,
  });

  if (!result.ok) {
    const status =
      result.reason === "UNCONFIGURED"
        ? 503
        : result.reason === "FORBIDDEN" || result.reason === "MFA_REQUIRED"
          ? 403
          : 401;
    const message =
      result.reason === "MFA_REQUIRED"
        ? "MFA (AAL2) verification required for payment administration."
        : result.reason === "FORBIDDEN"
          ? "Insufficient permissions for this payment action."
          : "Authentication required.";
    return {
      ok: false,
      response: NextResponse.json({ error: message }, { status }),
    };
  }

  return { ok: true, auth: result };
}
