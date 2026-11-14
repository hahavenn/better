import type { FilesToCreateUploads } from "~~/shared/types/files.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import FilesToCreateUploadsSchema from "~~/shared/schemas/files/toCreateUploads.js";

/**
 * Validate metadata for a batch of independent file uploads.
 *
 * @param toCreate - Untrusted upload reservation body
 *
 * @return Validated upload metadata or the first schema error
 */
export default function (
  toCreate: unknown,
): ValidatorResult<FilesToCreateUploads> {
  const parsed = FilesToCreateUploadsSchema.safeParse(toCreate);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect upload metadata",
    };
  }

  return {
    data: parsed.data,
  };
}
