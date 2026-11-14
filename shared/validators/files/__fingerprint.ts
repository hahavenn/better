import type { FileFingerprint } from "~~/shared/types/files.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import FileFingerprintSchema from "~~/shared/schemas/files/fingerprint.js";

/**
 * Validate a file content fingerprint request.
 *
 * @param fingerprint - Untrusted fingerprint request body
 *
 * @return Validated fingerprint data or the first schema error
 */
export default function (
  fingerprint: unknown,
): ValidatorResult<FileFingerprint> {
  const parsed = FileFingerprintSchema.safeParse(fingerprint);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect file fingerprint",
    };
  }

  return {
    data: parsed.data,
  };
}
