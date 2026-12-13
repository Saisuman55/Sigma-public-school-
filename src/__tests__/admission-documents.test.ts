import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

import { verifyFileMagicBytes } from "@/lib/admissions/document-security";
import {
  FORM_ACCESS_COOKIE_NAME,
  hashPayerMobile,
  readFormAccessToken,
  verifyPayerMobileHash,
} from "@/lib/payments/access-token";

describe("Document magic-byte validation & cookie-only access tokens", () => {
  it("accepts valid PDF, JPEG, and PNG magic bytes", () => {
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    expect(verifyFileMagicBytes(pdf)).toEqual({
      ok: true,
      mimeType: "application/pdf",
      ext: "pdf",
    });
    expect(verifyFileMagicBytes(jpg)).toEqual({
      ok: true,
      mimeType: "image/jpeg",
      ext: "jpg",
    });
    expect(verifyFileMagicBytes(png)).toEqual({
      ok: true,
      mimeType: "image/png",
      ext: "png",
    });
  });

  it("rejects executable, HTML, or empty payloads regardless of filename", () => {
    const exe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
    const html = new TextEncoder().encode("<html><script>alert(1)</script></html>");

    expect(verifyFileMagicBytes(exe).ok).toBe(false);
    expect(verifyFileMagicBytes(html).ok).toBe(false);
    expect(verifyFileMagicBytes(new Uint8Array([1, 2])).ok).toBe(false);
  });

  it("reads access token from HttpOnly cookie or Bearer header, never URL query params", () => {
    const urlOnlyReq = new NextRequest(
      "http://localhost:3000/api/admissions/draft?token=leaked-in-url"
    );
    expect(readFormAccessToken(urlOnlyReq)).toBe("");

    const cookieReq = new NextRequest("http://localhost:3000/api/admissions/draft", {
      headers: {
        cookie: `${FORM_ACCESS_COOKIE_NAME}=cookie-secret-token-1234567890`,
      },
    });
    expect(readFormAccessToken(cookieReq)).toBe("cookie-secret-token-1234567890");
  });

  it("hashes and verifies payer mobile bound to payment reference", () => {
    const ref = "SPS-ADM-PAY-ABCDEF123456";
    const hash = hashPayerMobile(ref, "+91 9439361634");
    expect(hash).toHaveLength(64);
    expect(verifyPayerMobileHash(ref, "9439361634", hash)).toBe(true);
    expect(verifyPayerMobileHash(ref, "9999999999", hash)).toBe(false);
  });
});
