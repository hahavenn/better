import type { NoteItemDataToCopy } from "~~/shared/types/spaces/values/notes/items/noteItems.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteItemToCopySchema from "~~/shared/schemas/spaces/values/notes/items/toCopy.js";

/**
 * Validate data for copying a note item to another note.
 *
 * @param toCopy - Data to validate
 */
export default function (toCopy: unknown): ValidatorResult<NoteItemDataToCopy> {
  const parsed = NoteItemToCopySchema.safeParse(toCopy);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect note item copy data",
    };
  }

  return {
    data: parsed.data,
  };
}
