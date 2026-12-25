import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logAdminAudit, requireAdminApi, type AdminRole } from "@/lib/auth/admin-guard";
import { createServiceRoleClient } from "@/lib/supabase/admin";

const ADMIN_ROLES = [
  "SUPER_ADMIN",
  "SCHOOL_ADMIN",
  "ADMISSION_OFFICER",
  "CONTENT_EDITOR",
  "CMS_EDITOR",
  "VIEWER",
] as const;

const createAdminUserSchema = z
  .object({
    email: z.string().trim().email().max(180),
    fullName: z.string().trim().min(2).max(120),
    role: z.enum(ADMIN_ROLES),
    password: z
      .string()
      .min(10, "Admin password must be at least 10 characters long.")
      .max(128),
  })
  .strict();

const patchAdminUserSchema = z
  .object({
    id: z.string().uuid(),
    role: z.enum(ADMIN_ROLES).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((d) => d.role !== undefined || d.isActive !== undefined, {
    message: "Provide role or isActive to update.",
  });

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi(["SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const { auth } = guard;
  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Service-role client unavailable." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createAdminUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid admin user payload." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const { fullName, role, password } = parsed.data;

  const { data: listData, error: listErr } =
    await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listErr) {
    console.error("[api/admin/users] listUsers_failed", { message: listErr.message });
    return NextResponse.json(
      { error: "Failed to query authentication users." },
      { status: 500 }
    );
  }

  let authUser = (listData?.users ?? []).find(
    (u) => (u.email ?? "").toLowerCase() === email
  );

  if (authUser) {
    const { data: upd, error: updErr } =
      await supabaseAdmin.auth.admin.updateUserById(authUser.id, {
        password,
        email_confirm: true,
      });
    if (updErr || !upd.user) {
      console.error("[api/admin/users] updateUser_failed", { message: updErr?.message });
      return NextResponse.json(
        { error: "Failed to update authentication account." },
        { status: 500 }
      );
    }
    authUser = upd.user;
  } else {
    const { data: cr, error: crErr } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
    if (crErr || !cr.user) {
      console.error("[api/admin/users] createUser_failed", { message: crErr?.message });
      return NextResponse.json(
        { error: "Failed to create authentication account." },
        { status: 500 }
      );
    }
    authUser = cr.user;
  }

  // Use parameterized equality filters instead of interpolated PostgREST .or() syntax
  const { data: byAuthId } = await supabaseAdmin
    .from("admin_users")
    .select("id")
    .eq("auth_user_id", authUser.id)
    .maybeSingle();

  const { data: byEmail } = !byAuthId
    ? await supabaseAdmin
        .from("admin_users")
        .select("id")
        .eq("email", email)
        .maybeSingle()
    : { data: null };

  const existingRow = byAuthId ?? byEmail;

  let savedRow: Record<string, unknown> | null = null;
  if (existingRow?.id) {
    const { data: updated, error: updErr } = await supabaseAdmin
      .from("admin_users")
      .update({
        email,
        auth_user_id: authUser.id,
        full_name: fullName,
        role,
        is_active: true,
      })
      .eq("id", existingRow.id)
      .select("id, email, full_name, role, is_active, auth_user_id, created_at")
      .single();
    if (updErr || !updated) {
      console.error("[api/admin/users] update_row_failed", { code: updErr?.code });
      return NextResponse.json(
        { error: "Failed to update admin user." },
        { status: 500 }
      );
    }
    savedRow = updated;
  } else {
    const { data: inserted, error: insErr } = await supabaseAdmin
      .from("admin_users")
      .insert({
        email,
        auth_user_id: authUser.id,
        full_name: fullName,
        role,
        is_active: true,
      })
      .select("id, email, full_name, role, is_active, auth_user_id, created_at")
      .single();
    if (insErr || !inserted) {
      console.error("[api/admin/users] insert_row_failed", { code: insErr?.code });
      return NextResponse.json(
        { error: "Failed to insert admin user." },
        { status: 500 }
      );
    }
    savedRow = inserted;
  }

  await logAdminAudit({
    actorAuthUserId: auth.userId,
    actorRole: auth.role,
    action: "UPSERT_ADMIN_USER",
    resourceType: "admin_users",
    resourceId: String(savedRow.id),
    metadata: { email, role },
  });

  return NextResponse.json({ user: savedRow }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminApi(["SUPER_ADMIN"]);
  if (!guard.ok) return guard.response;

  const { auth } = guard;
  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Service-role client unavailable." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = patchAdminUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid update payload." },
      { status: 400 }
    );
  }

  const { id, role, isActive } = parsed.data;

  const { data: target, error: fetchErr } = await supabaseAdmin
    .from("admin_users")
    .select("id, email, role, is_active, auth_user_id")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !target) {
    return NextResponse.json({ error: "Admin user not found." }, { status: 404 });
  }

  if (target.auth_user_id === auth.userId) {
    if (isActive === false) {
      return NextResponse.json(
        { error: "You cannot deactivate your own SUPER_ADMIN account." },
        { status: 400 }
      );
    }
    if (role && role !== ("SUPER_ADMIN" as AdminRole)) {
      return NextResponse.json(
        { error: "You cannot demote your own SUPER_ADMIN role." },
        { status: 400 }
      );
    }
  }

  // Prevent removing or demoting the last active SUPER_ADMIN
  if (
    target.role === "SUPER_ADMIN" &&
    target.is_active &&
    (isActive === false || (role !== undefined && role !== "SUPER_ADMIN"))
  ) {
    const { count } = await supabaseAdmin
      .from("admin_users")
      .select("id", { count: "exact", head: true })
      .eq("role", "SUPER_ADMIN")
      .eq("is_active", true);
    if ((count ?? 0) <= 1) {
      return NextResponse.json(
        { error: "Cannot deactivate or demote the last active SUPER_ADMIN account." },
        { status: 400 }
      );
    }
  }

  const updatePayload: Record<string, unknown> = {};
  if (role !== undefined) updatePayload.role = role;
  if (isActive !== undefined) updatePayload.is_active = isActive;

  const { data: updated, error: updErr } = await supabaseAdmin
    .from("admin_users")
    .update(updatePayload)
    .eq("id", id)
    .select("id, email, full_name, role, is_active, auth_user_id, created_at")
    .single();

  if (updErr || !updated) {
    console.error("[api/admin/users] patch_row_failed", { code: updErr?.code });
    return NextResponse.json(
      { error: "Failed to update admin user." },
      { status: 500 }
    );
  }

  await logAdminAudit({
    actorAuthUserId: auth.userId,
    actorRole: auth.role,
    action: "UPDATE_ADMIN_USER",
    resourceType: "admin_users",
    resourceId: id,
    metadata: updatePayload,
  });

  return NextResponse.json({ user: updated });
}
