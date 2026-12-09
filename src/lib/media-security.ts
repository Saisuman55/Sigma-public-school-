import "server-only";
import sharp from "sharp";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_IMAGE_DIMENSION = 2400;

export type DetectedImageFormat = "png" | "jpeg" | "webp";

export function detectImageSignature(
  buffer: Uint8Array
): DetectedImageFormat | null {
  if (buffer.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "png";
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpeg";
  }

  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "webp";
  }

  return null;
}

export function isValidPdfSignature(buffer: Uint8Array): boolean {
  if (buffer.length < 16) return false;
  // %PDF-
  const hasHeader =
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d;
  if (!hasHeader) return false;

  const tail = Buffer.from(
    buffer.subarray(Math.max(0, buffer.length - 1024))
  ).toString("latin1");
  return tail.includes("%%EOF");
}

/**
 * Validates raster magic bytes, enforces pixel bounds, strips EXIF/location
 * metadata, and re-encodes via sharp to eliminate embedded payloads.
 */
export async function sanitizeAndReencodeImage(raw: Buffer): Promise<{
  buffer: Buffer;
  contentType: string;
  extension: string;
  width: number;
  height: number;
}> {
  if (raw.byteLength > MAX_IMAGE_BYTES) {
    throw new Error("Image exceeds the 5 MB size limit.");
  }

  const sig = detectImageSignature(raw);
  if (!sig) {
    throw new Error(
      "Unsupported or invalid image signature. Only PNG, JPEG, and WebP are permitted."
    );
  }

  const instance = sharp(raw, { limitInputPixels: 25_000_000 });
  const meta = await instance.metadata();
  if (!meta.width || !meta.height) {
    throw new Error("Malformed image dimensions.");
  }

  const pipeline = instance
    .rotate()
    .resize({
      width: MAX_IMAGE_DIMENSION,
      height: MAX_IMAGE_DIMENSION,
      fit: "inside",
      withoutEnlargement: true,
    });

  let outBuffer: Buffer;
  let contentType: string;
  let extension: string;

  if (sig === "png") {
    outBuffer = await pipeline.png({ compressionLevel: 9 }).toBuffer();
    contentType = "image/png";
    extension = "png";
  } else if (sig === "webp") {
    outBuffer = await pipeline.webp({ quality: 86 }).toBuffer();
    contentType = "image/webp";
    extension = "webp";
  } else {
    outBuffer = await pipeline.jpeg({ quality: 86, mozjpeg: true }).toBuffer();
    contentType = "image/jpeg";
    extension = "jpg";
  }

  const finalMeta = await sharp(outBuffer).metadata();
  return {
    buffer: outBuffer,
    contentType,
    extension,
    width: finalMeta.width ?? meta.width,
    height: finalMeta.height ?? meta.height,
  };
}
