import { dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const PLAYWRIGHT_DIR = dirname(dirname(fileURLToPath(import.meta.url)));
const SPEC_FILE_SUFFIX = ".spec.ts";
const USERNAME_MAX_LENGTH = 40;

/**
 * Build a stable Playwright username from a spec file path.
 *
 * @description
 * `tests/playwright/specs/auth.spec.ts` becomes `pw_specs_auth`, while nested
 * paths keep every directory segment, for example
 * `specs/other/auth.spec.ts` becomes `pw_specs_other_auth`.
 *
 * @param file - Absolute Playwright spec file path
 * @return Stable username for the spec
 */
export default function (file: string) {
  const relativeFile = relative(PLAYWRIGHT_DIR, file);
  const withoutSuffix = relativeFile.endsWith(SPEC_FILE_SUFFIX)
    ? relativeFile.slice(0, -SPEC_FILE_SUFFIX.length)
    : relativeFile;
  const username = `pw_${withoutSuffix.split(sep).join("_")}`;

  if (username.length > USERNAME_MAX_LENGTH) {
    throw new RangeError(
      `Playwright username "${username}" exceeds ${USERNAME_MAX_LENGTH} characters`,
    );
  }

  return username;
}
