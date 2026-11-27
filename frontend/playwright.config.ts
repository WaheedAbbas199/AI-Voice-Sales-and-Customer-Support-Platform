import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e", timeout: 60_000, workers: 1, retries: 0, reporter: "list",
  use: { launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}, baseURL: process.env.WEB_URL || "http://localhost:3000", headless: true, viewport: { width: 1360, height: 860 } },
});
