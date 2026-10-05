import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { NoteValueDataToUpdate } from "~~/shared/types/workspaces/values/notes/values/notesValues.ts";

import NoteValueToUpdateSchema from "~~/shared/schemas/workspaces/values/notes/values/toUpdate.ts";

/**
 * Validate noteValue data to update
 */
export default function (
  toUpdate: unknown,
): ValidatorResult<NoteValueDataToUpdate> {
  const parsed = NoteValueToUpdateSchema.safeParse(toUpdate);

  if (!parsed.success) {
    return {
      error:
        parsed.error?.issues[0]?.message ??
        "Incorrect noteValue data to update",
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
