import type { NoteItemDataToMoveMany } from "~~/shared/types/spaces/values/notes/items/noteItems.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteItemsToMoveManySchema from "~~/shared/schemas/spaces/values/notes/items/toMoveMany.js";

/** Validate selected note items and their move target. */
export default function (
  data: unknown,
): ValidatorResult<NoteItemDataToMoveMany> {
  const parsed = NoteItemsToMoveManySchema.safeParse(data);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect note item move data",
    };
  }

  return {
    data: parsed.data,
  };
}
