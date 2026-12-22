/// <reference types="node" />

import process from "node:process";
import { defineConfig, devices } from "@playwright/test";

process.env["DATABASE_URL"] ??=
  "postgresql://better@127.0.0.1:5433/better_test";

const BASE_URL = process.env["SERVER_BASE_URL"] ?? "https://localhost:3002";

const DESKTOP_VIEWPORT = {
  height: 900,
  width: 1440,
} as const;
const TABLET_VIEWPORT = {
  height: 1024,
  width: 768,
} as const;
const MOBILE_VIEWPORT = {
  height: 844,
  width: 390,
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
  fullyParallel: true,
  globalSetup: "./tests/setup/playwrightGlobalSetup.ts",
  globalTeardown: "./tests/setup/playwrightGlobalTeardown.ts",
  outputDir: "test-results",
  projects: [
    {
      metadata: {
        abbreviation: "dl",
      },
      name: "desktop-light",
      use: {
        colorScheme: "light",
        viewport: DESKTOP_VIEWPORT,
      },
    },
    {
      metadata: {
        abbreviation: "dd",
      },
      name: "desktop-dark",
      use: {
        colorScheme: "dark",
        viewport: DESKTOP_VIEWPORT,
      },
    },
    {
      metadata: {
        abbreviation: "tl",
      },
      name: "tablet-light",
      use: {
        colorScheme: "light",
        viewport: TABLET_VIEWPORT,
      },
    },
    {
      metadata: {
        abbreviation: "td",
      },
      name: "tablet-dark",
      use: {
        colorScheme: "dark",
        viewport: TABLET_VIEWPORT,
      },
    },
    {
      metadata: {
        abbreviation: "ml",
      },
      name: "mobile-light",
      use: {
        colorScheme: "light",
        viewport: MOBILE_VIEWPORT,
      },
    },
    {
      metadata: {
        abbreviation: "md",
      },
      name: "mobile-dark",
      use: {
        colorScheme: "dark",
        viewport: MOBILE_VIEWPORT,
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
  testDir: "tests/playwright/tests",
  timeout: 60_000,
  repeatEach: 1,
  retries: 0,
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
