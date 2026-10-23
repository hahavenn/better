import type { NoteDataToCopyMany } from "~~/shared/types/spaces/values/notes/index.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteDataToCopyManySchema from "~~/shared/schemas/spaces/values/notes/toCopyMany.js";

/**
 * Validate data for copying selected notes to another space.
 *
 * @param toCopy - Data to validate
 */
export default function (toCopy: unknown): ValidatorResult<NoteDataToCopyMany> {
  const parsed = NoteDataToCopyManySchema.safeParse(toCopy);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect notes copy data",
    };
  }

  return {
    data: parsed.data,
  };
}
