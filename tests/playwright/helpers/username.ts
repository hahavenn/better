import { createHash } from "node:crypto";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { MAX_USERNAME_LENGTH } from "~~/shared/constants/users.js";

const PLAYWRIGHT_TESTS_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../tests",
);
const TEST_FILE_SUFFIX = ".test.ts";
const HASH_LENGTH = 8;

/**
 * Build a stable Playwright username from a test file path and project.
 *
 * @description The readable portion contains the complete path relative to `tests/playwright/tests`, while a short hash protects against collisions caused by normalization or truncation.
 * @param file - Absolute Playwright test file path
 * @param project - Stable Playwright project abbreviation
 * @return Stable username for the scenario and project
 */
export default function (file: string, project: string) {
  const relativeFile = relative(PLAYWRIGHT_TESTS_DIR, file)
    .split(sep)
    .join("/");
  const scenarioPath = relativeFile.endsWith(TEST_FILE_SUFFIX)
    ? relativeFile.slice(0, -TEST_FILE_SUFFIX.length)
    : relativeFile;
  const hash = createHash("sha256")
    .update(scenarioPath)
    .digest("hex")
    .slice(0, HASH_LENGTH);
  const readable = scenarioPath
    .replaceAll("/", "_")
    .replace(/[^\p{L}\d_-]+/gu, "_");
  const availableReadableLength =
    MAX_USERNAME_LENGTH - `pw_${project}__${hash}`.length;

  if (availableReadableLength < 1) {
    throw new RangeError("Playwright project abbreviation is too long");
  }

  return `pw_${project}_${readable.slice(0, availableReadableLength)}_${hash}`;
}
