import type { NoteDataToCreate } from "~~/shared/types/notes.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteToCreateSchema from "~~/shared/schemas/notes/toCreate.js";

/**
 * Validate given data for create note
 *
 * @param toCreate data to validate
 */
export default function (toCreate: unknown): ValidatorResult<NoteDataToCreate> {
  if (!Array.isArray(toCreate)) {
    return {
      error: "Array of notes expected",
    };
  }

  const parsed = NoteToCreateSchema.safeParse(toCreate);

  if (!(parsed.success && parsed.data)) {
    return {
      error:
        parsed.error?.issues[0]?.message ?? "Incorrect note data to create",
    };
  }

  return {
    data: parsed.data,
  };
}
