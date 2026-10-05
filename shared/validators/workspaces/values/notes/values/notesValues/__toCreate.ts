import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { NoteValueDataToCreate } from "~~/shared/types/workspaces/values/notes/values/notesValues.ts";

import NoteValueToCreateSchema from "~~/shared/schemas/workspaces/values/notes/values/toCreate.ts";

/**
 * Validate given data for create note value
 *
 * @param toCreate data to validate
 */
export default function (
  toCreate: unknown,
): ValidatorResult<NoteValueDataToCreate> {
  const parsed = NoteValueToCreateSchema.safeParse(toCreate);

  if (!(parsed.success && parsed.data)) {
    return {
      error:
        parsed.error?.issues[0]?.message ??
        "Incorrect note value data to create",
    };
  }

  if (parsed.data.updatedAt !== null && parsed.data.createdAt === null) {
    return {
      error: "Cannot specify updatedAt without createdAt",
    };
  }

  return {
    data: parsed.data,
  };
}
