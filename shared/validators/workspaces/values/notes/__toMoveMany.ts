import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { NoteDataToMoveMany } from "~~/shared/types/workspaces/values/notes/index.js";

import NoteDataToMoveManySchema from "~~/shared/schemas/workspaces/values/notes/toMoveMany.js";

/**
 * Validate data for moving selected notes to another workspace.
 *
 * @param toMove - Data to validate
 */
export default function (toMove: unknown): ValidatorResult<NoteDataToMoveMany> {
  const parsed = NoteDataToMoveManySchema.safeParse(toMove);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect notes move data",
    };
  }

  return {
    data: parsed.data,
  };
}
