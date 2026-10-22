import type { ValidatorResult } from "~~/shared/types/validators.js";

import NotesCopyAllQuerySchema from "~~/shared/schemas/workspaces/values/notes/copyAllQuery.js";

/**
 * Validate the explicit opt-in query for copying every note in a workspace.
 *
 * @param query - Query parameters to validate
 */
export default function (query: unknown): ValidatorResult<{
  copyAll: "true";
}> {
  const parsed = NotesCopyAllQuerySchema.safeParse(query);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect copy-all query",
    };
  }

  return {
    data: parsed.data,
  };
}
