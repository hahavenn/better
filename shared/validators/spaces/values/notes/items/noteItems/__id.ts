import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteIdSchema from "~~/shared/schemas/spaces/values/notes/_id.ts";

/**
 * Validate given note item id
 *
 * @param id noteItemId to validate
 */
export default function (id: unknown): ValidatorResult<NoteItemBase["id"]> {
  const parsed = NoteIdSchema.safeParse(id);

  if (!(parsed.success && parsed.data)) {
    return {
      error: parsed.error?.issues[0]?.message ?? "Incorrect note item id",
    };
  }

  return {
    data: parsed.data,
  };
}
