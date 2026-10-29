import type { NoteItemDataToUpdate } from "~~/shared/types/spaces/values/notes/items/noteItems";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteItemToUpdateSchema from "~~/shared/schemas/spaces/values/notes/items/toUpdate";

/**
 * Validate note item data to update
 */
export default function (
  toUpdate: unknown,
): ValidatorResult<NoteItemDataToUpdate> {
  const parsed = NoteItemToUpdateSchema.safeParse(toUpdate);

  if (!parsed.success) {
    return {
      error:
        parsed.error?.issues[0]?.message ??
        "Incorrect note item data to update",
    };
  }

  if (Object.keys(parsed.data).length === 0) {
    return {
      error: "No data to update",
    };
  }

  return {
    data: parsed.data,
  };
}
