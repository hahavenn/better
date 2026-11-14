import type { NoteFilesToCreateUploads } from "~~/shared/types/spaces/values/notes/items/files.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteFilesToCreateUploadsSchema from "~~/shared/schemas/spaces/values/notes/items/files/toCreateUploads.js";

/**
 * Validate upload metadata and its Notes-owned destination.
 *
 * @param toCreate - Untrusted Notes upload reservation body
 *
 * @return Validated destination and metadata or the first schema error
 */
export default function (
  toCreate: unknown,
): ValidatorResult<NoteFilesToCreateUploads> {
  const parsed = NoteFilesToCreateUploadsSchema.safeParse(toCreate);
  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Incorrect note upload metadata",
    };
  }

  return {
    data: parsed.data,
  };
}
