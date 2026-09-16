import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { NoteDataToCreate } from "~~/shared/types/workspaces/values/notes/index.ts";

import NoteToCreateSchema from "~~/shared/schemas/workspaces/values/notes/toCreate.ts";

/**
 * Validate given data for create note
 *
 * @param toCreate data to validate
 */
export default function (toCreate: unknown): ValidatorResult<NoteDataToCreate> {
  const parsed = NoteToCreateSchema.safeParse(toCreate);

  if (!(parsed.success && parsed.data)) {
    return {
      error:
        parsed.error?.issues[0]?.message ?? "Incorrect note data to create",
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
