/// <reference types="node" />

import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { defineVitestProject } from "@nuxt/test-utils/config";

const BUILD_DIR = join(
  tmpdir(),
  `better-nuxt-test-${process.pid}-${Date.now()}`,
);

export default defineVitestProject({
  test: {
    environment: "nuxt",
    environmentOptions: {
      nuxt: {
        overrides: {
          buildDir: BUILD_DIR,
        },
      },
    },
    include: [
      "tests/nuxt/**/*.{test,spec}.ts",
    ],
    name: "nuxt",
  },
});
