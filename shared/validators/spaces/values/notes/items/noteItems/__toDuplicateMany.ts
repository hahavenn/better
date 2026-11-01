import type { NoteItemIdsToDuplicate } from "~~/shared/types/spaces/values/notes/items/noteItems.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteItemsToDuplicateManySchema from "~~/shared/schemas/spaces/values/notes/items/toDuplicateMany.js";

/** Validate note item ids for one atomic duplication. */
export default function (
  ids: unknown,
): ValidatorResult<NoteItemIdsToDuplicate> {
  const parsed = NoteItemsToDuplicateManySchema.safeParse(ids);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect note item ids",
    };
  }

  return {
    data: parsed.data,
  };
}
