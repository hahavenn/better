import type { ValidatorResult } from "~~/shared/types/validators.js";

import NotesSetChecklistAllQuerySchema from "~~/shared/schemas/workspaces/values/notes/setChecklistAllQuery.js";

/**
 * Validate the explicit opt-in query for setting every note's checklist mode.
 *
 * @param query - Query parameters to validate
 */
export default function (query: unknown): ValidatorResult<{
  checklistAll: "true";
  enabled: "false" | "true";
}> {
  const parsed = NotesSetChecklistAllQuerySchema.safeParse(query);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect checklist-all query",
    };
  }

  return {
    data: parsed.data,
  };
}
