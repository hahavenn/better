import type { NoteValueBase } from "~~/shared/types/spaces/values/notes/values/notesValues";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteIdSchema from "~~/shared/schemas/spaces/values/notes/_id.ts";

/**
 * Validate given noteValue id
 *
 * @param id noteValueId to validate
 */
export default function (id: unknown): ValidatorResult<NoteValueBase["id"]> {
  const parsed = NoteIdSchema.safeParse(id);

  if (!(parsed.success && parsed.data)) {
    return {
      error: parsed.error?.issues[0]?.message ?? "Incorrect noteValue id",
    };
  }

  return {
    data: parsed.data,
  };
}
