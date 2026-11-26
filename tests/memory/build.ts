import { join } from "node:path";
import process from "node:process";
import type { NitroConfig } from "nitropack";
import { build, loadNuxt } from "nuxt";

const DIRECTORY = process.env["BETTER_MEMORY_DIRECTORY"];
if (!DIRECTORY) {
  throw new Error("Run this build through npm run test:memory");
}
const NITRO_CONFIG = {
  preset: "node-server",
  output: {
    dir: join(DIRECTORY, "output"),
  },
} satisfies NitroConfig;
const nuxt = await loadNuxt({
  cwd: process.cwd(),
  dotenv: false,
  overrides: {
    dev: false,
    buildDir: join(DIRECTORY, "nuxt"),
    nitro: NITRO_CONFIG,
  },
});
try {
  await build(nuxt);
} finally {
  await nuxt.close();
}
