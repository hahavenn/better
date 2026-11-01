import type { NoteItemIdsToDelete } from "~~/shared/types/spaces/values/notes/items/noteItems.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteItemsToDeleteManySchema from "~~/shared/schemas/spaces/values/notes/items/toDeleteMany.js";

/** Validate note item ids for one atomic deletion. */
export default function (ids: unknown): ValidatorResult<NoteItemIdsToDelete> {
  const parsed = NoteItemsToDeleteManySchema.safeParse(ids);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect note item ids",
    };
  }

  return {
    data: parsed.data,
  };
}
