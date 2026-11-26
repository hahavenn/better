/// <reference types="node" />

import { join } from "node:path";
import process from "node:process";
import { defineConfig } from "@playwright/test";

const DIRECTORY = process.env["BETTER_MEMORY_DIRECTORY"];
if (!DIRECTORY) {
  throw new Error(
    "Use npm run test:memory to start the isolated production environment",
  );
}

export default defineConfig({
  testDir: "tests/memory/scenarios",
  outputDir: join(DIRECTORY, "results"),
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 240_000,
  reporter: [
    [
      "list",
    ],
    [
      "json",
      {
        outputFile: join(DIRECTORY, "playwright.json"),
      },
    ],
  ],
  projects: [
    {
      name: "memory-chromium",
      metadata: {
        abbreviation: "mc",
      },
    },
  ],
  use: {
    baseURL: process.env["SERVER_BASE_URL"],
    viewport: {
      width: 1440,
      height: 900,
    },
    colorScheme: "light",
    reducedMotion: "no-preference",
    locale: "en-US",
    timezoneId: "Europe/Moscow",
    trace: "off",
    video: "off",
    screenshot: "only-on-failure",
  },
});
