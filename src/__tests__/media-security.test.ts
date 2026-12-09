import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  detectImageSignature,
  isValidPdfSignature,
  sanitizeAndReencodeImage,
} from "@/lib/media-security";

describe("Media & PDF security validation", () => {
  it("rejects SVG payloads disguised as image bytes", async () => {
    const svg = Buffer.from('<svg onload="alert(1)"></svg>');
    expect(detectImageSignature(svg)).toBeNull();
    await expect(sanitizeAndReencodeImage(svg)).rejects.toThrow();
  });

  it("validates and re-encodes real PNG images while stripping metadata", async () => {
    const png = await sharp({
      create: {
        width: 40,
        height: 40,
        channels: 3,
        background: { r: 16, g: 43, b: 82 },
      },
    })
      .png()
      .toBuffer();

    expect(detectImageSignature(png)).toBe("png");
    const out = await sanitizeAndReencodeImage(png);
    expect(out.contentType).toBe("image/png");
    expect(out.width).toBe(40);
    expect(out.height).toBe(40);
  });

  it("validates PDF header and %%EOF marker and rejects spoofed bytes", () => {
    const validPdf = Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF\n");
    const fakePdf = Buffer.from("<html><script>alert(1)</script></html>");
    expect(isValidPdfSignature(validPdf)).toBe(true);
    expect(isValidPdfSignature(fakePdf)).toBe(false);
  });
});
