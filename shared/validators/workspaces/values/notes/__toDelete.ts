import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { NoteIdsToDelete } from "~~/shared/types/workspaces/values/notes/index.js";

import NoteIdsToDeleteSchema from "~~/shared/schemas/workspaces/values/notes/toDelete.js";

/**
 * Validate note ids for one atomic deletion.
 *
 * @param ids - Note ids to validate
 */
export default function (ids: unknown): ValidatorResult<NoteIdsToDelete> {
  const parsed = NoteIdsToDeleteSchema.safeParse(ids);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect note ids",
    };
  }

  return {
    data: parsed.data,
  };
}
