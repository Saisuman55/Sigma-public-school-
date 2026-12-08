import { createBrowserSupabaseClient } from "./supabase/client";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function uploadSchoolMediaImage(
  file: File,
  folder: "branding" | "gallery"
): Promise<{ url?: string; error?: string }> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return {
      error: "Invalid file type. Please upload a PNG, JPG, WebP, or SVG image.",
    };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return {
      error: "Image exceeds the 5 MB size limit. Please compress or resize it.",
    };
  }

  const supabase = createBrowserSupabaseClient();
  if (!supabase) {
    return { error: "Supabase is not configured." };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${folder}/${folder}-${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from("school-media")
    .upload(path, file, { upsert: true, contentType: file.type });

  if (error) {
    return { error: `Upload failed: ${error.message}` };
  }

  const { data } = supabase.storage.from("school-media").getPublicUrl(path);
  return { url: data.publicUrl };
}
