import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { NoteDataToMove } from "~~/shared/types/workspaces/values/notes/index.js";

import NoteToTargetWorkspaceSchema from "~~/shared/schemas/workspaces/values/notes/toTargetWorkspace.js";

/**
 * Validate data for moving a note to another workspace.
 *
 * @param toMove - Data to validate
 */
export default function (toMove: unknown): ValidatorResult<NoteDataToMove> {
  const parsed = NoteToTargetWorkspaceSchema.safeParse(toMove);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect note move data",
    };
  }

  return {
    data: parsed.data,
  };
}
