import { defineConfig } from "@playwright/test";

export default defineConfig({
  outputDir: "output",
  reporter: "list",
  globalSetup: "./preview.ts",
  use: {
    baseURL: process.env.VISUAL_BASE_URL,
    channel: "chrome",
    reducedMotion: "reduce",
    timezoneId: "UTC",
    screenshot: "only-on-failure"
  }
});
