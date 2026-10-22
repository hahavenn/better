import type { ValidatorResult } from "~~/shared/types/validators.js";

import NotesMoveAllQuerySchema from "~~/shared/schemas/workspaces/values/notes/moveAllQuery.js";

/**
 * Validate the explicit opt-in query for moving every note in a workspace.
 *
 * @param query - Query parameters to validate
 */
export default function (query: unknown): ValidatorResult<{
  moveAll: "true";
}> {
  const parsed = NotesMoveAllQuerySchema.safeParse(query);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect move-all query",
    };
  }

  return {
    data: parsed.data,
  };
}
