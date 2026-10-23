import type { NoteDataToSetChecklistMany } from "~~/shared/types/spaces/values/notes/index.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteDataToSetChecklistManySchema from "~~/shared/schemas/spaces/values/notes/toSetChecklistMany.js";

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
