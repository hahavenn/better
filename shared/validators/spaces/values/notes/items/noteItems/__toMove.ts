import type { NoteItemDataToMove } from "~~/shared/types/spaces/values/notes/items/noteItems.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteItemToMoveSchema from "~~/shared/schemas/spaces/values/notes/items/toMove.js";

/**
 * Validate data for moving a note item to another or a newly created note.
 *
 * @param toMove - Data to validate
 */
export default function (toMove: unknown): ValidatorResult<NoteItemDataToMove> {
  const parsed = NoteItemToMoveSchema.safeParse(toMove);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect note item move data",
    };
  }

  return {
    data: parsed.data,
  };
}
