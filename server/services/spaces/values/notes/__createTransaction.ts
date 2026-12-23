import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";
import type { SpacePerTypeDataToCreate } from "~~/shared/types/spaces/core.js";

import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";

import __prepareToCreate from "./__prepareToCreate.js";

type NotesToCreate = Extract<
  SpacePerTypeDataToCreate,
  {
    type: typeof SPACE_TYPES.NOTES;
  }
>;

/**
 * Create initial Notes items inside a space transaction.
 *
 * @param tx - Active space creation transaction
 * @param spaceId - Generated parent space id
 * @param values - Notes from the type-specific space creation payload
 * @return Repository transaction result
 */
export default async function (
  tx: Transaction,
  spaceId: DbSpace["id"],
  values: NotesToCreate["values"],
) {
  if (values.length === 0) {
    return {
      data: {
        success: true as const,
      },
    };
  }

  const prepared = await __prepareToCreate(
    values.map((value) => ({
      ...value,
      spaceId,
    })),
  );

  return NotesRepository.runCreateMultipleWithNoteItemsTransaction(
    tx,
    prepared,
  );
}
