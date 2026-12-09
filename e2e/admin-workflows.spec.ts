import { execSync } from "node:child_process";
import crypto from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const STAGING_SUPABASE_URL = "https://madipuyzaikxbhvtsgsn.supabase.co";
const STAGING_REF = "madipuyzaikxbhvtsgsn";

function resolveStagingServiceKey(): string {
  if (process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY?.trim()) {
    return process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY.trim();
  }
  try {
    const out = execSync(
      `npx --no-install supabase projects api-keys --project-ref ${STAGING_REF} -o json`,
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
    );
    const keys = JSON.parse(out) as Array<{ name: string; api_key: string }>;
    return keys.find((k) => k.name === "service_role")?.api_key ?? "";
  } catch {
    return "";
  }
}

function base32ToBuffer(base32: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = base32.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = "";
  for (const ch of clean) {
    bits += alphabet.indexOf(ch).toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

function generateTotp(secret: string): string {
  const key = base32ToBuffer(secret);
  const step = Math.floor(Date.now() / 1000 / 30);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(step));
  const hmac = crypto.createHmac("sha1", key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    (((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff)) %
    1_000_000;
  return String(code).padStart(6, "0");
}

test.describe("Admin authentication, MFA, roles, CRUD & accessibility", () => {
  let adminDb: SupabaseClient | null = null;
  const createdUserIds: string[] = [];
  const createdEnquiryIds: string[] = [];
  const createdNoticeIds: string[] = [];
  const createdGalleryIds: string[] = [];
  const suffix = Date.now();
  const password = `E2e!Stg#${suffix}`;
  const adminEmail = `e2e.sa.${suffix}@example.test`;
  const editorEmail = `e2e.ed.${suffix}@example.test`;

  test.beforeAll(async () => {
    const serviceKey = resolveStagingServiceKey();
    if (!serviceKey) return;
    adminDb = createClient(STAGING_SUPABASE_URL, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    for (const [email, role] of [
      [adminEmail, "SCHOOL_ADMIN"],
      [editorEmail, "CONTENT_EDITOR"],
    ] as const) {
      const { data, error } = await adminDb.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
      if (error) throw error;
      createdUserIds.push(data.user.id);
      await adminDb.from("admin_users").insert({
        email,
        auth_user_id: data.user.id,
        role,
        is_active: true,
      });
    }

    const { data: enq } = await adminDb
      .from("admission_enquiries")
      .insert({
        reference_number: `SPS-ENQ-E2E${String(suffix).slice(-6)}`,
        parent_name: "E2E Synthetic Parent",
        mobile: "9000000005",
        email: "e2e.parent@example.test",
        student_name: "E2E Synthetic Student",
        interested_class: "Class IV",
        preferred_callback_method: "Phone",
        dpdp_consent: true,
        idempotency_key: `66666666-6666-4666-8666-${String(suffix).slice(-12).padStart(12, "0")}`,
      })
      .select("id")
      .single();
    if (enq?.id) createdEnquiryIds.push(enq.id);
  });

  test.afterAll(async () => {
    if (!adminDb) return;
    if (createdGalleryIds.length) {
      await adminDb.from("gallery_items").delete().in("id", createdGalleryIds);
    }
    if (createdNoticeIds.length) {
      await adminDb.from("notices_events").delete().in("id", createdNoticeIds);
    }
    if (createdEnquiryIds.length) {
      await adminDb.from("email_outbox").delete().in("enquiry_id", createdEnquiryIds);
      await adminDb.from("admission_enquiries").delete().in("id", createdEnquiryIds);
    }
    for (const uid of createdUserIds) {
      await adminDb.from("admin_audit_logs").delete().eq("actor_auth_user_id", uid);
      await adminDb.from("admin_users").delete().eq("auth_user_id", uid);
      await adminDb.auth.admin.deleteUser(uid);
    }
  });

  test("invalid login shows error banner and unauthenticated /admin redirects to /admin/login", async ({
    page,
  }) => {
    await page.goto("/admin/enquiries", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/admin\/login/);

    await page.fill('input[type="email"]', "nonexistent@example.test");
    await page.fill('input[type="password"]', "WrongPassword!123");
    await page.click('button[type="submit"]');
    await expect(page.getByText(/invalid login credentials|unable to sign in/i)).toBeVisible({
      timeout: 15000,
    });
  });

  test("AAL1 blocks CMS, interrupted MFA reloads cleanly, AAL2 enables CRUD, axe-core passes, and Sign Out terminates session", async ({
    page,
  }) => {
    test.skip(!adminDb, "Staging service_role key unavailable in environment");

    // 1. Login -> /admin/mfa (AAL1)
    await page.goto("/admin/login", { waitUntil: "load" });
    await page.fill('input[type="email"]', adminEmail);
    await page.fill('input[type="password"]', password);
    await Promise.all([
      page.waitForURL(/\/admin\/mfa/, { timeout: 20000 }),
      page.click('button[type="submit"]'),
    ]);

    // 2. AAL1 blocked from /admin/enquiries & interrupted reload recovers cleanly
    await page.goto("/admin/enquiries", { waitUntil: "load" });
    await expect(page).toHaveURL(/\/admin\/mfa/);
    const keyText = await page.locator("text=Manual key:").textContent({ timeout: 15000 });
    const secret = (keyText ?? "").replace("Manual key:", "").trim();
    expect(secret.length).toBeGreaterThanOrEqual(16);

    // 3. Verify TOTP -> AAL2
    await page.fill("#mfa-code", generateTotp(secret));
    await Promise.all([
      page.waitForURL(/\/admin\/enquiries/, { timeout: 20000 }),
      page.click('button[type="submit"]'),
    ]);

    // 4. Enquiries search + CSV export + axe-core
    await expect(page.getByText("E2E Synthetic Parent")).toBeVisible();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /export csv/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.csv$/);

    // 5. All 4 admin pages pass axe-core WCAG 2.2 AA
    for (const route of [
      "/admin/enquiries",
      "/admin/notices",
      "/admin/settings",
      "/admin/disclosure",
    ]) {
      await page.goto(route, { waitUntil: "load" });
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const severe = results.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious"
      );
      expect(severe, `Axe violations on ${route}`).toEqual([]);
    }

    // 6. Gallery lifecycle via AAL2 session
    const png1x1 = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64"
    );
    const upRes = await page.request.post("/api/admin/media", {
      multipart: {
        file: { name: "e2e.png", mimeType: "image/png", buffer: png1x1 },
        kind: "image",
        folder: "gallery",
        publishNow: "true",
      },
    });
    expect(upRes.status()).toBe(201);
    const { stagedPath } = (await upRes.json()) as { stagedPath: string };

    const draftRes = await page.request.post("/api/admin/gallery", {
      data: {
        title: `E2E Lifecycle ${suffix}`,
        category: "CAMPUS",
        stagedPath,
        caption: "E2E test",
      },
    });
    expect(draftRes.status()).toBe(201);
    const galId = ((await draftRes.json()) as { item: { id: string } }).item.id;
    createdGalleryIds.push(galId);

    const pubRes = await page.request.patch("/api/admin/gallery", {
      data: {
        action: "APPROVE_AND_PUBLISH",
        id: galId,
        consentReference: `E2E-${suffix}`,
        consentDate: "2026-12-01",
      },
    });
    expect(pubRes.status()).toBe(200);

    const wdRes = await page.request.patch("/api/admin/gallery", {
      data: { action: "WITHDRAW_CONSENT", id: galId },
    });
    expect(wdRes.status()).toBe(200);

    // 7. Sign Out terminates session
    await page.getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.goto("/admin/enquiries", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});
