import type { ValidatorResult } from "~~/shared/types/validators.js";

import NotesDeleteAllQuerySchema from "~~/shared/schemas/workspaces/values/notes/deleteAllQuery.js";

/**
 * Validate the explicit opt-in query for deleting every note in a workspace.
 *
 * @param query - Query parameters to validate
 */
export default function (query: unknown): ValidatorResult<{
  deleteAll: "true";
}> {
  const parsed = NotesDeleteAllQuerySchema.safeParse(query);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect delete-all query",
    };
  }

  return {
    data: parsed.data,
  };
}
