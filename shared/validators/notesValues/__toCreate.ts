import type { NoteValueDataToCreate } from "~~/shared/types/notesValues.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteValueToCreateSchema from "~~/shared/schemas/notes/values/toCreate.js";

/**
 * Validate given data for create note value
 *
 * @param toCreate data to validate
 */
export default function (
  toCreate: unknown,
): ValidatorResult<NoteValueDataToCreate> {
  if (!Array.isArray(toCreate)) {
    return {
      error: "Array of notes values expected",
    };
  }

  const parsed = NoteValueToCreateSchema.safeParse(toCreate);

  if (!(parsed.success && parsed.data)) {
    return {
      error:
        parsed.error?.issues[0]?.message ??
        "Incorrect note value data to create",
    };
  }

  return {
    data: parsed.data,
  };
}
