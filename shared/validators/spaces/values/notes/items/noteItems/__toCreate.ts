import type { NoteItemDataToCreate } from "~~/shared/types/spaces/values/notes/items/noteItems";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import NoteItemToCreateSchema from "~~/shared/schemas/spaces/values/notes/items/toCreate";

/**
 * Validate given data for creating a note item
 *
 * @param toCreate data to validate
 */
export default function (
  toCreate: unknown,
): ValidatorResult<NoteItemDataToCreate> {
  const parsed = NoteItemToCreateSchema.safeParse(toCreate);

  if (!(parsed.success && parsed.data)) {
    return {
      error:
        parsed.error?.issues[0]?.message ??
        "Incorrect note item data to create",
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
