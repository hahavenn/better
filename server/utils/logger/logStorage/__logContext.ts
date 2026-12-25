import { resolve } from "node:path";
import process from "node:process";

/**
 * Single server-process queue shared by both Pino channels and log management.
 */
const logContext = {
  directory: resolve(
    process.env["BETTER_MEMORY_DIRECTORY"] || process.cwd(),
    process.env["NUXT_BUILD_DIR"] === ".nuxt-test-server"
      ? "logs/test"
      : "logs",
  ),
  fileLimit: 10_000_000,
  pending: Promise.resolve(),
  queuedBytes: 0,
};
export default logContext;
