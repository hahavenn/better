import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { NoteValueDataToMove } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import NoteValueToMoveSchema from "~~/shared/schemas/workspaces/values/notes/values/toMove.js";

/**
 * Validate data for moving a note value to another or a newly created note.
 *
 * @param toMove - Data to validate
 */
export default function (
  toMove: unknown,
): ValidatorResult<NoteValueDataToMove> {
  const parsed = NoteValueToMoveSchema.safeParse(toMove);

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Incorrect note value move data",
    };
  }

  return {
    data: parsed.data,
  };
}
