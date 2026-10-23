import type { NoteDataToMove } from "~~/shared/types/spaces/values/notes/index.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteToTargetSpaceSchema from "~~/shared/schemas/spaces/values/notes/toTargetSpace.js";

/**
 * Validate data for moving a note to another space.
 *
 * @param toMove - Data to validate
 */
export default function (toMove: unknown): ValidatorResult<NoteDataToMove> {
  const parsed = NoteToTargetSpaceSchema.safeParse(toMove);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect note move data",
    };
  }

  return {
    data: parsed.data,
  };
}
