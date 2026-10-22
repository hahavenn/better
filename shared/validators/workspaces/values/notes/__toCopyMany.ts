import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { NoteDataToCopyMany } from "~~/shared/types/workspaces/values/notes/index.js";

import NoteDataToCopyManySchema from "~~/shared/schemas/workspaces/values/notes/toCopyMany.js";

/**
 * Validate data for copying selected notes to another workspace.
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
