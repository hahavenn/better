import { defineVitestProject } from "@nuxt/test-utils/config";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: {
      DB_FILE_NAME: "file:dev.db",
      /**
       * Named like this because `process.env` has existing variable for `BASE_URL`
       */
      SERVER_BASE_URL: "http://localhost:3000",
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
          include: [
            "tests/{e2e,unit}/*.{test,spec}.ts",
            "tests/unit/**/*.{test,spec}.ts",
          ],
          name: "unit",
        },
      },
      await defineVitestProject({
        test: {
          environment: "nuxt",
          include: [
            "tests/nuxt/**/*.{test,spec}.ts",
          ],
          name: "nuxt",
        },
      }),
      {
        test: {
          alias: {
            "~~/": new URL("./", import.meta.url).pathname,
          },
          environment: "node",
          fileParallelism: false,
          globalSetup: [
            "./tests/setup/api.ts",
          ],
          include: [
            "tests/api/**/*.{test,spec}.ts",
          ],
          name: "api",
          setupFiles: [
            "./tests/setup/customMatchers.ts",
          ],
        },
      },
    ],
  },
});
