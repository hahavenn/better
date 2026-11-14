import { rm } from "node:fs/promises";
import { resolve } from "node:path";

/**
 * Clear only the disposable file directory selected by dev:test.
 *
 * @description
 * Called after a successful test database reset, outside individual scenarios.
 * Development and production directories are never inferred or removed.
 */
export default async function () {
  await rm(resolve("storage/test/files"), {
    recursive: true,
    force: true,
  });
}
