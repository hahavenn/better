import type { FileMetadata } from "~~/shared/types/files.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import FileIdSchema from "~~/shared/schemas/files/_id.js";

/**
 * Validate a file or upload resource identifier.
 *
 * @param id - Untrusted resource identifier
 *
 * @return Parsed UUID v4 or the first schema error
 */
export default function (id: unknown): ValidatorResult<FileMetadata["id"]> {
  const parsed = FileIdSchema.safeParse(id);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect file id",
    };
  }

  return {
    data: parsed.data,
  };
}
