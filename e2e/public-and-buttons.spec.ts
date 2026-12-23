import { expect, test } from "@playwright/test";

const PUBLIC_ROUTES = [
  "/",
  "/about",
  "/academics",
  "/activities",
  "/admissions",
  "/admissions/enquiry",
  "/admissions/status",
  "/calendar",
  "/contact",
  "/facilities",
  "/gallery",
  "/mandatory-public-disclosure",
  "/news",
  "/privacy-policy",
  "/terms",
];

test.describe("Public routes, navigation, and interactive controls", () => {
  test("every public route returns 200, has non-empty title, zero console errors, and 404 handles unknown routes", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" && !msg.text().includes("font-size:0;color:transparent")) {
        consoleErrors.push(msg.text());
      }
    });

    for (const route of PUBLIC_ROUTES) {
      const res = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(res?.status(), `Route ${route} status`).toBe(200);
      await expect(page).toHaveTitle(/Sigma Public School/i);
      await expect(page.locator("header")).toBeVisible();
      await expect(page.locator("footer")).toBeVisible();
    }

    expect(consoleErrors).toEqual([]);

    const notFound = await page.goto("/this-page-does-not-exist-404", {
      waitUntil: "domcontentloaded",
    });
    expect(notFound?.status()).toBe(404);
  });

  test("header desktop nav, floating quick actions, admission popup, and scroll-to-top work", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "load" });

    // AdmissionPopup opens after ~3s
    const popupClose = page.getByRole("button", { name: /maybe later/i });
    await expect(popupClose).toBeVisible({ timeout: 6000 });
    await popupClose.click();
    await expect(popupClose).toBeHidden();

    // Header links
    const nav = page.locator("header nav");
    for (const label of ["About", "Academics", "Facilities", "Activities", "Gallery", "Notices", "Contact"]) {
      await expect(nav.getByRole("link", { name: label })).toBeVisible();
    }

    // FloatingQuickActions
    const enquiryDock = page.getByRole("link", { name: /new admission enquiry/i });
    await expect(enquiryDock).toBeVisible();
    await expect(enquiryDock).toHaveAttribute("href", "/admissions/enquiry");

    // Scroll down -> ScrollToTopButton appears and scrolls back to top
    await page.evaluate(() => window.scrollTo(0, 1200));
    const scrollBtn = page.getByRole("button", { name: /scroll to top/i });
    await expect(scrollBtn).toBeVisible();
    await scrollBtn.click();
    await page.waitForTimeout(400);
    const yAfter = await page.evaluate(() => window.scrollY);
    expect(yAfter).toBeLessThan(200);
  });

  test("mobile navigation drawer and mobile quick action bar work on 375x812", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("sps_admission_popup_2027_28_dismissed", "1");
    });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const menuBtn = page.getByRole("button", { name: /open navigation menu/i });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();

    const mobileDialog = page.getByRole("dialog", { name: /mobile navigation/i });
    await expect(mobileDialog).toBeVisible();
    await mobileDialog.getByRole("link", { name: "Academics" }).click();
    await expect(page).toHaveURL(/\/academics/);
  });

  test("academics stage tabs switch content panels", async ({ page }) => {
    await page.goto("/academics", { waitUntil: "domcontentloaded" });

    for (const stage of ["Preparatory", "Middle", "Secondary", "Foundational"]) {
      const tab = page.getByRole("tab", { name: new RegExp(stage, "i") });
      await expect(tab).toBeVisible();
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");
    }
  });

  test("admissions bilingual toggle, searchable FAQ, and form client validation work", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("sps_admission_popup_2027_28_dismissed", "1");
    });
    await page.goto("/admissions", { waitUntil: "load" });

    // BilingualAdmissionSummary toggle
    const odiaBtn = page.getByRole("tab", { name: "ଓଡ଼ିଆ (Odia)" });
    await expect(odiaBtn).toBeVisible();
    await odiaBtn.click();
    await expect(page.getByText(/ନାମଲେଖା ସୂଚନା/i)).toBeVisible();
    await page.getByRole("tab", { name: "English", exact: true }).first().click();

    // ParentFaqAccordion search + clear
    const faqSearch = page.getByPlaceholder(/search admission questions/i);
    await faqSearch.fill("zzzz-nonexistent-query");
    const clearBtn = page.getByRole("button", { name: /clear search/i });
    await expect(clearBtn).toBeVisible();
    await clearBtn.click();
    await expect(faqSearch).toHaveValue("");

    // Navigate to dedicated Admission Enquiry page and verify HTML5 required constraint
    await page.getByRole("link", { name: /go to enquiry form/i }).click();
    await expect(page).toHaveURL(/\/admissions\/enquiry/);
    await page.getByRole("button", { name: /submit admission enquiry/i }).click();
    const isParentMissing = await page
      .locator("#parent_name")
      .evaluate((el) => (el as HTMLInputElement).validity.valueMissing);
    expect(isParentMissing).toBe(true);
  });

  test("news search/filter tabs, gallery category tabs, and disclosure print button work", async ({
    page,
  }) => {
    await page.goto("/news", { waitUntil: "domcontentloaded" });
    const searchInput = page.getByPlaceholder(/search notices/i);
    await searchInput.fill("zzzz-no-match");
    await expect(page.getByRole("button", { name: /clear search/i })).toBeVisible();
    await page.getByRole("button", { name: /clear search/i }).click();

    await page.goto("/gallery", { waitUntil: "domcontentloaded" });
    for (const cat of ["All", "Campus", "Academics", "Sports", "Events"]) {
      await page.getByRole("button", { name: new RegExp(`^${cat}\\b`, "i") }).click();
    }

    await page.addInitScript(() => {
      window.localStorage.setItem("sps_admission_popup_2027_28_dismissed", "1");
      (window as unknown as { __printed?: boolean }).__printed = false;
      window.print = () => {
        (window as unknown as { __printed?: boolean }).__printed = true;
      };
    });
    await page.goto("/mandatory-public-disclosure", { waitUntil: "load" });
    await page.getByRole("button", { name: /print \/ save as pdf/i }).click();
    const printed = await page.evaluate(
      () => (window as unknown as { __printed?: boolean }).__printed
    );
    expect(printed).toBe(true);
  });
});
