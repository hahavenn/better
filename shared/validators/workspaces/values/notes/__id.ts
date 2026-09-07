import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { NoteBase } from "~~/shared/types/workspaces/values/notes/index.ts";

import NoteIdSchema from "~~/shared/schemas/workspaces/values/notes/_id.ts";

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
