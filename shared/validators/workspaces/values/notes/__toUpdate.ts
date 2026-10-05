import type { ValidatorResult } from "~~/shared/types/validators.js";
import type {
  NoteBase,
  NoteDataToUpdate,
} from "~~/shared/types/workspaces/values/notes/index.ts";

import NoteToUpdateSchema from "~~/shared/schemas/workspaces/values/notes/toUpdate.ts";

/**
 * Validate note to update
 *
 * @param noteId id of note to update
 * @param toUpdate note to update
 */
export default function (
  noteId: NoteBase["id"],
  toUpdate: unknown,
): ValidatorResult<NoteDataToUpdate> {
  const parsed = NoteToUpdateSchema.safeParse(toUpdate);

  if (!parsed.success) {
    return {
      error:
        parsed.error?.issues[0]?.message ?? "Incorrect note data to update",
    };
  }

  if (Object.keys(parsed.data).length === 0) {
    return {
      error: "No data to update",
    };
  }

  if (parsed.data.afterId === noteId) {
    return {
      error: "Note's after id can't be same as noteId itself",
    };
  }

  return {
    data: parsed.data,
  };
}
