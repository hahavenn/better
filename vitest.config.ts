import process from "node:process";
import { defineConfig } from "vitest/config";

import testTags from "./tests/tags.js";

export default defineConfig({
  test: {
    tags: testTags,
    env: {
      DATABASE_URL: "postgresql://better@127.0.0.1:5433/better_test",
      /**
       * Named like this because `process.env` has existing variable for `BASE_URL`
       */
      SERVER_BASE_URL:
        process.env["SERVER_BASE_URL"] ?? "https://localhost:3002",
    },
    projects: [
      {
        test: {
          alias: {
            "#imports": new URL(
              "./tests/helpers/imports/__alias.ts",
              import.meta.url,
            ).pathname,
            "~/": new URL("./app/", import.meta.url).pathname,
            "~~/": new URL("./", import.meta.url).pathname,
          },
          environment: "node",
          exclude: [
            "tests/unit/stores/uploads/**/*.test.ts",
            "tests/unit/stores/previews/**/*.test.ts",
            "tests/unit/stores/spaces/values/notes/recordings.test.ts",
          ],
          include: [
            "tests/{e2e,unit}/*.{test,spec}.ts",
            "tests/unit/**/*.{test,spec}.ts",
          ],
          name: "unit",
        },
      },
      {
        define: {
          "import.meta.client": "true",
          "import.meta.server": "false",
        },
        test: {
          alias: {
            "#imports": new URL(
              "./tests/helpers/imports/__alias.ts",
              import.meta.url,
            ).pathname,
            "~/": new URL("./app/", import.meta.url).pathname,
            "~~/": new URL("./", import.meta.url).pathname,
          },
          environment: "node",
          include: [
            "tests/unit/stores/uploads/**/*.test.ts",
            "tests/unit/stores/previews/**/*.test.ts",
            "tests/unit/stores/spaces/values/notes/recordings.test.ts",
          ],
          name: "unitBrowser",
        },
      },
      ...[
        {
          exclude: [
            "tests/api/admin/storage.test.ts",
          ],
          include: [
            "tests/api/**/*.{test,spec}.ts",
          ],
          name: "api",
          sequence: {
            groupOrder: 1,
          },
        },
        {
          include: [
            "tests/api/admin/storage.test.ts",
          ],
          name: "apiStorage",
          sequence: {
            groupOrder: 0,
          },
        },
      ].map((project) => ({
        test: {
          alias: {
            "#imports": new URL(
              "./tests/helpers/imports/__alias.ts",
              import.meta.url,
            ).pathname,
            "~~/": new URL("./", import.meta.url).pathname,
          },
          environment: "node",
          globalSetup: [
            "./tests/setup/api.ts",
          ],
          setupFiles: [
            "./tests/setup/customMatchers.ts",
          ],
          ...project,
        },
      })),
    ],
  },
});
