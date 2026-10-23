import type { NoteBase } from "~~/shared/types/spaces/values/notes";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteIdSchema from "~~/shared/schemas/spaces/values/notes/_id.ts";

/**
 * Validate given note id
 *
 * @param id noteId to validate
 */
export default function (id: unknown): ValidatorResult<NoteBase["id"]> {
  const parsed = NoteIdSchema.safeParse(id);

  if (!(parsed.success && parsed.data)) {
    return {
      error: parsed.error?.issues[0]?.message ?? "Incorrect note id",
    };
  }

  return {
    data: parsed.data,
  };
}
