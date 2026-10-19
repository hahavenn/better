import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { NoteDataToCopy } from "~~/shared/types/workspaces/values/notes/index.js";

import NoteToCopySchema from "~~/shared/schemas/workspaces/values/notes/toCopy.js";

/**
 * Validate data for copying a note to another workspace.
 *
 * @param toCopy - Data to validate
 */
export default function (toCopy: unknown): ValidatorResult<NoteDataToCopy> {
  const parsed = NoteToCopySchema.safeParse(toCopy);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect note copy data",
    };
  }

  return {
    data: parsed.data,
  };
}
