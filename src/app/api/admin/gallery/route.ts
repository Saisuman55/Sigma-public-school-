import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logAdminAudit, requireAdminApi } from "@/lib/auth/admin-guard";

const GALLERY_CATEGORIES = [
  "CAMPUS",
  "ACADEMICS",
  "SPORTS",
  "EVENTS",
] as const;

const createDraftSchema = z
  .object({
    title: z.string().trim().min(2).max(160),
    category: z.enum(GALLERY_CATEGORIES),
    stagedPath: z
      .string()
      .trim()
      .min(5)
      .max(260)
      .refine(
        (p) => /^gallery\/[a-zA-Z0-9._-]+$/.test(p) && !p.includes(".."),
        {
          message: "Invalid stagedPath.",
        }
      ),
    caption: z.string().trim().max(400).optional().default(""),
  })
  .strict();

const patchGallerySchema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("APPROVE_AND_PUBLISH"),
      id: z.string().uuid(),
      consentReference: z.string().trim().min(3).max(120),
      consentDate: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
        .refine(
          (val) => {
            const [year, month, day] = val.split("-").map(Number);
            const parsed = new Date(Date.UTC(year, month - 1, day));
            if (
              Number.isNaN(parsed.getTime()) ||
              parsed.getUTCFullYear() !== year ||
              parsed.getUTCMonth() + 1 !== month ||
              parsed.getUTCDate() !== day
            ) {
              return false;
            }
            return parsed.getTime() <= Date.now() + 86_400_000;
          },
          { message: "Invalid calendar date or consent date is in the future." }
        ),
    })
    .strict(),
  z
    .object({
      action: z.literal("WITHDRAW_CONSENT"),
      id: z.string().uuid(),
      reason: z.string().trim().max(240).optional().default(""),
    })
    .strict(),
]);

const SAFE_GALLERY_OBJECT_RE = /^gallery\/[a-zA-Z0-9._-]+$/;

function extractSchoolMediaPaths(
  storagePath: string | null | undefined,
  imageUrl: string | null | undefined
): string[] {
  const paths = new Set<string>();
  const trimmedStorage = storagePath?.trim() ?? "";
  if (
    trimmedStorage &&
    SAFE_GALLERY_OBJECT_RE.test(trimmedStorage) &&
    !trimmedStorage.includes("..")
  ) {
    paths.add(trimmedStorage);
  }
  if (imageUrl) {
    const marker = "/storage/v1/object/public/school-media/";
    const idx = imageUrl.indexOf(marker);
    if (idx !== -1) {
      try {
        const extracted = decodeURIComponent(
          imageUrl.slice(idx + marker.length).split("?")[0]
        );
        if (
          extracted &&
          SAFE_GALLERY_OBJECT_RE.test(extracted) &&
          !extracted.includes("..")
        ) {
          paths.add(extracted);
        }
      } catch {
        // Ignore malformed percent-encoding so consent withdrawal still proceeds
      }
    }
  }
  return Array.from(paths);
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi([
    "SUPER_ADMIN",
    "SCHOOL_ADMIN",
    "CONTENT_EDITOR",
    "CMS_EDITOR",
  ]);
  if (!guard.ok) return guard.response;

  const { auth } = guard;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createDraftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid gallery draft." },
      { status: 400 }
    );
  }

  const { title, category, stagedPath, caption } = parsed.data;

  const { data, error } = await auth.supabase
    .from("gallery_items")
    .insert({
      title,
      category,
      image_url: "",
      staged_path: stagedPath,
      storage_path: "",
      caption,
      is_published: false,
      consent_status: "PENDING",
      consent_reference: "",
      consent_date: null,
      approved_by: null,
      approved_at: null,
    })
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to save gallery draft." },
      { status: 500 }
    );
  }

  await logAdminAudit({
    actorAuthUserId: auth.userId,
    actorRole: auth.role,
    action: "CREATE_GALLERY_DRAFT",
    resourceType: "gallery_items",
    resourceId: String(data.id),
    metadata: { stagedPath },
  });

  return NextResponse.json({ item: data }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminApi(["SUPER_ADMIN", "SCHOOL_ADMIN"]);
  if (!guard.ok) return guard.response;

  const { auth } = guard;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = patchGallerySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid gallery update." },
      { status: 400 }
    );
  }

  const payload = parsed.data;

  const { data: existing, error: fetchErr } = await auth.supabase
    .from("gallery_items")
    .select("*")
    .eq("id", payload.id)
    .single();

  if (fetchErr || !existing) {
    return NextResponse.json(
      { error: "Gallery item not found." },
      { status: 404 }
    );
  }

  if (payload.action === "APPROVE_AND_PUBLISH") {
    if (existing.consent_status === "WITHDRAWN") {
      return NextResponse.json(
        {
          error:
            "Consent was withdrawn for this item. Re-upload a new consented photograph instead.",
        },
        { status: 409 }
      );
    }

    let finalStoragePath = String(existing.storage_path ?? "");
    let finalImageUrl = String(existing.image_url ?? "");
    const stagedPath = String(existing.staged_path ?? "");

    if (!finalStoragePath && stagedPath) {
      const { data: blob, error: dlErr } = await auth.supabase.storage
        .from("private-staging")
        .download(stagedPath);

      if (dlErr || !blob) {
        return NextResponse.json(
          {
            error: `Failed to read staged image from private-staging: ${
              dlErr?.message ?? "Missing staged object"
            }`,
          },
          { status: 500 }
        );
      }

      const rawExt = (stagedPath.split(".").pop() || "jpg").toLowerCase();
      const ext =
        rawExt === "png" || rawExt === "webp" || rawExt === "jpeg" || rawExt === "jpg"
          ? rawExt
          : "jpg";
      const contentType =
        ext === "png"
          ? "image/png"
          : ext === "webp"
          ? "image/webp"
          : "image/jpeg";
      const targetPath = `gallery/${randomUUID()}.${ext}`;
      const bytes = Buffer.from(await blob.arrayBuffer());

      const { error: pubErr } = await auth.supabase.storage
        .from("school-media")
        .upload(targetPath, bytes, {
          contentType,
          cacheControl: "public, max-age=60, must-revalidate",
          upsert: false,
        });

      if (pubErr) {
        return NextResponse.json(
          { error: "Failed to publish image to public gallery storage." },
          { status: 500 }
        );
      }

      const { data: pubUrlData } = auth.supabase.storage
        .from("school-media")
        .getPublicUrl(targetPath);

      finalStoragePath = targetPath;
      finalImageUrl = pubUrlData.publicUrl;
    }

    if (!finalImageUrl) {
      return NextResponse.json(
        { error: "No staged or public image available to publish." },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const { data: updated, error: updateErr } = await auth.supabase
      .from("gallery_items")
      .update({
        consent_status: "VERIFIED",
        consent_reference: payload.consentReference,
        consent_date: payload.consentDate,
        approved_by: auth.userId,
        approved_at: nowIso,
        is_published: true,
        staged_path: "",
        storage_path: finalStoragePath,
        image_url: finalImageUrl,
      })
      .eq("id", payload.id)
      .select()
      .single();

    if (updateErr || !updated) {
      if (finalStoragePath && finalStoragePath !== String(existing.storage_path ?? "")) {
        await auth.supabase.storage.from("school-media").remove([finalStoragePath]);
      }
      return NextResponse.json(
        { error: "Failed to update gallery item." },
        { status: 500 }
      );
    }

    if (stagedPath && finalStoragePath !== String(existing.storage_path ?? "")) {
      await auth.supabase.storage.from("private-staging").remove([stagedPath]);
    }

    await logAdminAudit({
      actorAuthUserId: auth.userId,
      actorRole: auth.role,
      action: "PUBLISH_GALLERY_ITEM",
      resourceType: "gallery_items",
      resourceId: payload.id,
      metadata: {
        consentReference: payload.consentReference,
        consentDate: payload.consentDate,
        storagePath: finalStoragePath,
      },
    });

    return NextResponse.json({ item: updated });
  }

  // WITHDRAW_CONSENT: Immediately tombstone/unpublish the DB record FIRST so the
  // public website hides the photo even if storage deletion fails, then delete storage.
  const publicPaths = extractSchoolMediaPaths(
    existing.storage_path as string | undefined,
    existing.image_url as string | undefined
  );
  const stagedPath = String(existing.staged_path ?? "");
  const hasStagedPath = Boolean(stagedPath && !stagedPath.includes(".."));
  const hasStorageObjects = publicPaths.length > 0 || hasStagedPath;

  const nowIso = new Date().toISOString();
  const { data: withdrawn, error: withdrawErr } = await auth.supabase
    .from("gallery_items")
    .update({
      consent_status: "WITHDRAWN",
      is_published: false,
      image_url: "",
      storage_path: "",
      staged_path: "",
      withdrawn_by: auth.userId,
      withdrawn_at: nowIso,
      storage_cleanup_pending: hasStorageObjects,
    })
    .eq("id", payload.id)
    .select()
    .single();

  if (withdrawErr || !withdrawn) {
    return NextResponse.json(
      { error: withdrawErr?.message ?? "Failed to record consent withdrawal." },
      { status: 500 }
    );
  }

  if (publicPaths.length > 0) {
    const { error: rmPubErr } = await auth.supabase.storage
      .from("school-media")
      .remove(publicPaths);
    if (rmPubErr) {
      await logAdminAudit({
        actorAuthUserId: auth.userId,
        actorRole: auth.role,
        action: "WITHDRAW_GALLERY_CONSENT_STORAGE_FAILED",
        resourceType: "gallery_items",
        resourceId: payload.id,
        metadata: {
          bucket: "school-media",
          paths: publicPaths,
          error: rmPubErr.message,
        },
      });
      return NextResponse.json(
        {
          error: `Record unpublished & consent withdrawn, but public storage deletion failed (${rmPubErr.message}). Retry cleanup.`,
          item: withdrawn,
          storageCleanupPending: true,
        },
        { status: 500 }
      );
    }
  }

  if (hasStagedPath) {
    const { error: rmStageErr } = await auth.supabase.storage
      .from("private-staging")
      .remove([stagedPath]);
    if (rmStageErr) {
      await logAdminAudit({
        actorAuthUserId: auth.userId,
        actorRole: auth.role,
        action: "WITHDRAW_GALLERY_CONSENT_STORAGE_FAILED",
        resourceType: "gallery_items",
        resourceId: payload.id,
        metadata: {
          bucket: "private-staging",
          paths: [stagedPath],
          error: rmStageErr.message,
        },
      });
      return NextResponse.json(
        {
          error: `Record unpublished & consent withdrawn, but staged storage deletion failed (${rmStageErr.message}). Retry cleanup.`,
          item: withdrawn,
          storageCleanupPending: true,
        },
        { status: 500 }
      );
    }
  }

  if (hasStorageObjects) {
    await auth.supabase
      .from("gallery_items")
      .update({ storage_cleanup_pending: false })
      .eq("id", payload.id);
  }

  await logAdminAudit({
    actorAuthUserId: auth.userId,
    actorRole: auth.role,
    action: "WITHDRAW_GALLERY_CONSENT",
    resourceType: "gallery_items",
    resourceId: payload.id,
    metadata: {
      removedPublicPaths: publicPaths,
      reason: payload.reason || undefined,
    },
  });

  return NextResponse.json({
    item: { ...withdrawn, storage_cleanup_pending: false },
  });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminApi(["SUPER_ADMIN", "SCHOOL_ADMIN"]);
  if (!guard.ok) return guard.response;

  const { auth } = guard;
  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid gallery item ID." }, { status: 400 });
  }

  const { data: existing, error: fetchErr } = await auth.supabase
    .from("gallery_items")
    .select("*")
    .eq("id", id)
    .single();

  if (fetchErr || !existing) {
    return NextResponse.json(
      { error: "Gallery item not found." },
      { status: 404 }
    );
  }

  const publicPaths = extractSchoolMediaPaths(
    existing.storage_path as string | undefined,
    existing.image_url as string | undefined
  );
  if (publicPaths.length > 0) {
    const { error: rmPubErr } = await auth.supabase.storage
      .from("school-media")
      .remove(publicPaths);
    if (rmPubErr) {
      return NextResponse.json(
        { error: `Failed to delete public image: ${rmPubErr.message}` },
        { status: 500 }
      );
    }
  }

  const stagedPath = String(existing.staged_path ?? "");
  if (stagedPath && !stagedPath.includes("..")) {
    const { error: rmStageErr } = await auth.supabase.storage
      .from("private-staging")
      .remove([stagedPath]);
    if (rmStageErr) {
      return NextResponse.json(
        { error: `Failed to delete staged image: ${rmStageErr.message}` },
        { status: 500 }
      );
    }
  }

  const { error: delErr } = await auth.supabase
    .from("gallery_items")
    .delete()
    .eq("id", id);

  if (delErr) {
    return NextResponse.json(
      { error: `Failed to delete gallery record: ${delErr.message}` },
      { status: 500 }
    );
  }

  await logAdminAudit({
    actorAuthUserId: auth.userId,
    actorRole: auth.role,
    action: "DELETE_GALLERY_ITEM",
    resourceType: "gallery_items",
    resourceId: id,
    metadata: { removedPublicPaths: publicPaths },
  });

  return NextResponse.json({ ok: true });
}
