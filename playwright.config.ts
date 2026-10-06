import process from "node:process";
import { defineConfig, devices } from "@playwright/test";

const BASE_URL = process.env["SERVER_BASE_URL"] ?? "http://localhost:3000";

const DESKTOP_VIEWPORT = {
  height: 900,
  width: 1440,
} as const;

export default defineConfig({
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      scale: "css",
    },
  },
  forbidOnly: true,
  fullyParallel: false,
  outputDir: "test-results",
  projects: [
    {
      name: "desktop-light",
      use: {
        colorScheme: "light",
        viewport: DESKTOP_VIEWPORT,
      },
    },
    {
      name: "desktop-dark",
      use: {
        colorScheme: "dark",
        viewport: DESKTOP_VIEWPORT,
      },
    },
  ],
  reporter: [
    [
      "list",
    ],
    [
      "html",
      {
        open: "never",
      },
    ],
  ],
  snapshotPathTemplate:
    "{testDir}/../screenshots/{projectName}/{testFilePath}/{arg}{ext}",
  testDir: "tests/playwright/specs",
  timeout: 60_000,
  use: {
    ...devices["Desktop Chrome"],
    baseURL: BASE_URL,
    deviceScaleFactor: 1,
    locale: "en-US",
    reducedMotion: "reduce",
    screenshot: "only-on-failure",
    timezoneId: "Europe/Moscow",
    trace: "retain-on-failure",
    video: "retain-on-failure",
  },
  workers: 1,
});
