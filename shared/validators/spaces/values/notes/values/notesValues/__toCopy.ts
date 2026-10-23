import type { NoteValueDataToCopy } from "~~/shared/types/spaces/values/notes/values/notesValues.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteValueToCopySchema from "~~/shared/schemas/spaces/values/notes/values/toCopy.js";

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
