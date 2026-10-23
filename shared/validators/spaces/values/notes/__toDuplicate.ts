import type { NoteIdsToDuplicate } from "~~/shared/types/spaces/values/notes/index.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteIdsToDuplicateSchema from "~~/shared/schemas/spaces/values/notes/toDuplicate.js";

/**
 * Validate note ids for one atomic duplication.
 *
 * @param ids - Note ids to validate
 */
export default function (ids: unknown): ValidatorResult<NoteIdsToDuplicate> {
  const parsed = NoteIdsToDuplicateSchema.safeParse(ids);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect note ids",
    };
  }

  return {
    data: parsed.data,
  };
}
