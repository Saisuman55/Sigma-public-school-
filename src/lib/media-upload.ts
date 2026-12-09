const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function uploadSchoolMediaImage(
  file: File,
  folder: "branding" | "gallery"
): Promise<{ url?: string; error?: string }> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return {
      error: "Invalid file type. Please upload a PNG, JPG, or WebP image (SVG is not permitted).",
    };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return {
      error: "Image exceeds the 5 MB size limit. Please compress or resize it.",
    };
  }

  const formData = new FormData();
  formData.set("file", file);
  formData.set("kind", "image");
  formData.set("folder", folder);
  formData.set("publishNow", "true");

  try {
    const res = await fetch("/api/admin/media", {
      method: "POST",
      body: formData,
    });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      return { error: data.error || "Upload failed." };
    }
    return { url: data.url };
  } catch {
    return { error: "Network error while uploading image." };
  }
}
