import type { NoteDataToCopy } from "~~/shared/types/spaces/values/notes/index.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteToTargetSpaceSchema from "~~/shared/schemas/spaces/values/notes/toTargetSpace.js";

/**
 * Validate data for copying a note to another space.
 *
 * @param toCopy - Data to validate
 */
export default function (toCopy: unknown): ValidatorResult<NoteDataToCopy> {
  const parsed = NoteToTargetSpaceSchema.safeParse(toCopy);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect note copy data",
    };
  }

  return {
    data: parsed.data,
  };
}
