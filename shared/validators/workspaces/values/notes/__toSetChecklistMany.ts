import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { NoteDataToSetChecklistMany } from "~~/shared/types/workspaces/values/notes/index.js";

import NoteDataToSetChecklistManySchema from "~~/shared/schemas/workspaces/values/notes/toSetChecklistMany.js";

/**
 * Validate per-note checklist mode updates.
 *
 * @param updates - Checklist updates to validate
 */
export default function (
  updates: unknown,
): ValidatorResult<NoteDataToSetChecklistMany> {
  const parsed = NoteDataToSetChecklistManySchema.safeParse(updates);

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Incorrect note checklist updates",
    };
  }

  return {
    data: parsed.data,
  };
}
