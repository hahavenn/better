import { rm } from "node:fs/promises";
import { join } from "node:path";

import { UUID_V4_REGEX } from "~~/shared/constants/regexes.js";

import __context from "./__context.js";

/**
 * Remove original bytes and tus metadata.
 *
 * @description
 * Repeating a partially completed removal also removes any remaining metadata.
 *
 * @param id - Validated resource UUID
 *
 * @return Completion after both storage records are removed
 */
export default async function (id: string): Promise<void> {
  if (!UUID_V4_REGEX.test(id)) {
    throw new Error("Invalid file identifier");
  }
  await rm(join(__context.directory, id), {
    force: true,
  });
  await __context.store.configstore.delete(id);
}
