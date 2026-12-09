import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { name: "small-mobile", width: 320, height: 640 },
  { name: "standard-mobile", width: 375, height: 812 },
  { name: "large-mobile", width: 430, height: 932 },
  { name: "tablet-portrait", width: 768, height: 1024 },
  { name: "tablet-landscape", width: 1024, height: 768 },
  { name: "laptop", width: 1366, height: 768 },
  { name: "desktop", width: 1440, height: 900 },
  { name: "large-desktop", width: 1920, height: 1080 },
];

const RESPONSIVE_ROUTES = [
  "/",
  "/academics",
  "/admissions",
  "/mandatory-public-disclosure",
  "/contact",
];

const A11Y_ROUTES = [
  "/",
  "/about",
  "/academics",
  "/activities",
  "/admissions",
  "/contact",
  "/facilities",
  "/gallery",
  "/mandatory-public-disclosure",
  "/news",
  "/privacy-policy",
  "/terms",
  "/admin/login",
];

test.describe("8-Viewport Responsive Matrix & WCAG 2.2 AA Accessibility", () => {
  for (const vp of VIEWPORTS) {
    test(`zero horizontal overflow & broken images at ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of RESPONSIVE_ROUTES) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(overflow, `Horizontal overflow on ${route} at ${vp.width}x${vp.height}`).toBe(false);

        const brokenImgs = await page.evaluate(() =>
          Array.from(document.querySelectorAll("img"))
            .filter((img) => img.complete && img.naturalWidth === 0)
            .map((img) => img.getAttribute("src"))
        );
        expect(brokenImgs, `Broken images on ${route}`).toEqual([]);
      }
    });
  }

  for (const route of A11Y_ROUTES) {
    test(`WCAG 2.2 AA axe-core zero critical/serious violations on ${route}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(route, { waitUntil: "load" });
      await page.waitForTimeout(300);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const severe = results.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious"
      );
      expect(
        severe,
        `Axe severe violations on ${route}: ${JSON.stringify(severe.map((v) => v.id))}`
      ).toEqual([]);
    });
  }
});
