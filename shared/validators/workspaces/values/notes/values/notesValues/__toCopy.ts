import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { NoteValueDataToCopy } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import NoteValueToCopySchema from "~~/shared/schemas/workspaces/values/notes/values/toCopy.js";

/**
 * Validate data for copying a note value to another note.
 *
 * @param toCopy - Data to validate
 */
export default function (
  toCopy: unknown,
): ValidatorResult<NoteValueDataToCopy> {
  const parsed = NoteValueToCopySchema.safeParse(toCopy);

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Incorrect note value copy data",
    };
  }

  return {
    data: parsed.data,
  };
}
