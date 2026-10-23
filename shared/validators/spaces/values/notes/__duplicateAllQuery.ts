import type { ValidatorResult } from "~~/shared/types/validators.js";

import NotesDuplicateAllQuerySchema from "~~/shared/schemas/spaces/values/notes/duplicateAllQuery.js";

/**
 * Validate the explicit opt-in query for duplicating every note in a space.
 *
 * @param query - Query parameters to validate
 */
export default function (query: unknown): ValidatorResult<{
  duplicateAll: "true";
}> {
  const parsed = NotesDuplicateAllQuerySchema.safeParse(query);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect duplicate-all query",
    };
  }

  return {
    data: parsed.data,
  };
}
