import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { logAdminAudit, requireAdminApi } from "@/lib/auth/admin-guard";
import {
  isValidPdfSignature,
  MAX_PDF_BYTES,
  sanitizeAndReencodeImage,
} from "@/lib/media-security";

export async function POST(request: NextRequest) {
  const guard = await requireAdminApi([
    "SUPER_ADMIN",
    "SCHOOL_ADMIN",
    "CONTENT_EDITOR",
    "CMS_EDITOR",
  ]);
  if (!guard.ok) return guard.response;

  const { auth } = guard;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const kind = String(formData.get("kind") ?? "image");
    const folder = String(formData.get("folder") ?? "gallery");
    // Default to private-staging unless explicitly published by an authorized admin
    const publishNow = String(formData.get("publishNow") ?? "false") === "true";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const safeFolder =
      folder === "branding" || folder === "gallery" || folder === "disclosures"
        ? folder
        : "gallery";

    // Student/campus gallery photographs MUST always enter private-staging and
    // require a verified parental consent + senior admin approval workflow.
    // Never publish gallery images directly via publishNow=true.
    const effectivePublishNow = safeFolder === "gallery" ? false : publishNow;

    const rawBuffer = Buffer.from(await file.arrayBuffer());

    if (kind === "pdf") {
      if (rawBuffer.byteLength > MAX_PDF_BYTES) {
        return NextResponse.json(
          { error: "PDF exceeds the 10 MB size limit." },
          { status: 400 }
        );
      }
      if (!isValidPdfSignature(rawBuffer)) {
        return NextResponse.json(
          { error: "Invalid PDF signature or malformed PDF file." },
          { status: 400 }
        );
      }

      const objectPath = `${safeFolder}/${randomUUID()}.pdf`;

      // Stage in private-staging first
      const { error: stageErr } = await auth.supabase.storage
        .from("private-staging")
        .upload(objectPath, rawBuffer, {
          contentType: "application/pdf",
          upsert: false,
        });

      if (stageErr) {
        return NextResponse.json(
          { error: `Staging upload failed: ${stageErr.message}` },
          { status: 500 }
        );
      }

      if (!effectivePublishNow) {
        await logAdminAudit({
          actorAuthUserId: auth.userId,
          actorRole: auth.role,
          action: "STAGE_PDF",
          resourceType: "storage",
          resourceId: objectPath,
        });
        return NextResponse.json({ stagedPath: objectPath }, { status: 201 });
      }

      const { error: pubErr } = await auth.supabase.storage
        .from("public-disclosures")
        .upload(objectPath, rawBuffer, {
          contentType: "application/pdf",
          cacheControl: "public, max-age=3600",
          upsert: false,
        });

      if (pubErr) {
        return NextResponse.json(
          { error: `Publish failed: ${pubErr.message}` },
          { status: 500 }
        );
      }

      await auth.supabase.storage.from("private-staging").remove([objectPath]);
      const { data } = auth.supabase.storage
        .from("public-disclosures")
        .getPublicUrl(objectPath);

      await logAdminAudit({
        actorAuthUserId: auth.userId,
        actorRole: auth.role,
        action: "PUBLISH_PDF",
        resourceType: "storage",
        resourceId: objectPath,
      });

      return NextResponse.json({ url: data.publicUrl }, { status: 201 });
    }

    // Raster image pipeline (SVG rejected, EXIF stripped, re-encoded)
    const sanitized = await sanitizeAndReencodeImage(rawBuffer);
    const objectPath = `${safeFolder}/${randomUUID()}.${sanitized.extension}`;

    const { error: stageErr } = await auth.supabase.storage
      .from("private-staging")
      .upload(objectPath, sanitized.buffer, {
        contentType: sanitized.contentType,
        upsert: false,
      });

    if (stageErr) {
      return NextResponse.json(
        { error: `Staging upload failed: ${stageErr.message}` },
        { status: 500 }
      );
    }

    if (!effectivePublishNow) {
      await logAdminAudit({
        actorAuthUserId: auth.userId,
        actorRole: auth.role,
        action: "STAGE_IMAGE",
        resourceType: "storage",
        resourceId: objectPath,
      });
      return NextResponse.json(
        {
          stagedPath: objectPath,
          requiresConsentApproval: safeFolder === "gallery",
        },
        { status: 201 }
      );
    }

    const { error: pubErr } = await auth.supabase.storage
      .from("school-media")
      .upload(objectPath, sanitized.buffer, {
        contentType: sanitized.contentType,
        cacheControl: "public, max-age=86400",
        upsert: false,
      });

    if (pubErr) {
      return NextResponse.json(
        { error: `Publish failed: ${pubErr.message}` },
        { status: 500 }
      );
    }

    await auth.supabase.storage.from("private-staging").remove([objectPath]);
    const { data } = auth.supabase.storage
      .from("school-media")
      .getPublicUrl(objectPath);

    await logAdminAudit({
      actorAuthUserId: auth.userId,
      actorRole: auth.role,
      action: "PUBLISH_IMAGE",
      resourceType: "storage",
      resourceId: objectPath,
      metadata: { width: sanitized.width, height: sanitized.height },
    });

    return NextResponse.json({ url: data.publicUrl }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Media validation failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminApi([
    "SUPER_ADMIN",
    "SCHOOL_ADMIN",
    "CONTENT_EDITOR",
    "CMS_EDITOR",
  ]);
  if (!guard.ok) return guard.response;

  const { auth } = guard;
  const bucket = request.nextUrl.searchParams.get("bucket") ?? "";
  const objectPath = request.nextUrl.searchParams.get("path") ?? "";

  if (
    !["private-staging", "school-media", "public-disclosures"].includes(bucket) ||
    !objectPath ||
    objectPath.includes("..")
  ) {
    return NextResponse.json(
      { error: "Invalid bucket or object path." },
      { status: 400 }
    );
  }

  const { error } = await auth.supabase.storage.from(bucket).remove([objectPath]);
  if (error) {
    return NextResponse.json(
      { error: `Failed to delete object: ${error.message}` },
      { status: 500 }
    );
  }

  await logAdminAudit({
    actorAuthUserId: auth.userId,
    actorRole: auth.role,
    action: "DELETE_MEDIA",
    resourceType: "storage",
    resourceId: `${bucket}/${objectPath}`,
  });

  return NextResponse.json({ ok: true });
}
