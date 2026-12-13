import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

function resolveBypassSecret(): string {
  if (process.env.VERCEL_AUTOMATION_BYPASS_SECRET?.trim()) {
    return process.env.VERCEL_AUTOMATION_BYPASS_SECRET.trim();
  }
  const bypassPath = path.join(os.homedir(), ".config", "sigma-staging-bypass");
  if (fs.existsSync(bypassPath)) {
    return fs.readFileSync(bypassPath, "utf8").trim();
  }
  return "";
}

const baseURL =
  process.env.PREVIEW_URL?.trim() ||
  "https://sigma-public-sc-git-fcc40f-saisumansamantaray184-9572s-projects.vercel.app";

const bypassSecret = resolveBypassSecret();

export default defineConfig({
  testDir: "./e2e",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    extraHTTPHeaders: bypassSecret
      ? {
          "x-vercel-protection-bypass": bypassSecret,
          "x-vercel-set-bypass-cookie": "true",
        }
      : {},
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
