import type { NoteItemDataToCopyMany } from "~~/shared/types/spaces/values/notes/items/noteItems.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteItemsToCopyManySchema from "~~/shared/schemas/spaces/values/notes/items/toCopyMany.js";

/** Validate selected note items and their copy target. */
export default function (
  data: unknown,
): ValidatorResult<NoteItemDataToCopyMany> {
  const parsed = NoteItemsToCopyManySchema.safeParse(data);

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Incorrect note item copy data",
    };
  }

  return {
    data: parsed.data,
  };
}
