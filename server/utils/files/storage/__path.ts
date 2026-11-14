import { join } from "node:path";

import { UUID_V4_REGEX } from "~~/shared/constants/regexes.js";

import __context from "./__context.js";

/**
 * Resolve a validated resource identifier inside the configured directory.
 *
 * @param id - Resource UUID
 *
 * @return Absolute original path
 */
export default function (id: string): string {
  if (!UUID_V4_REGEX.test(id)) {
    throw new Error("Invalid file identifier");
  }
  return join(__context.directory, id);
}
