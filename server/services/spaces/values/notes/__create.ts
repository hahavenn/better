import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type {
  NoteDataToCreate,
  NotesCreationResult,
} from "~~/shared/types/spaces/values/notes/index.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";
import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";

import __prepareToCreate from "./__prepareToCreate.js";

/**
 * Create notes
 *
 * @description
 * Cascades `updatedAt` up the hierarchy: the parent space gets the same
 * timestamp as the last created note (one timestamp per operation)
 *
 * @param toCreate - notes to create
 * @param spaceId - id of space notes are created in
 *
 * @returns creation result (success with created ids mapped to tempIds) or repository error
 */
export default async function (
  toCreate: NoteDataToCreate[],
  spaceId: DbSpace["id"],
): Promise<
  | NotesCreationResult
  | {
      error: CustomErrorType;
    }
> {
  const preparedToCreate = await __prepareToCreate(toCreate);

  const operationUpdatedAt = preparedToCreate.at(-1)?.updatedAt;

  const createResult = await NotesRepository.create(
    preparedToCreate,
    operationUpdatedAt
      ? (tx) =>
          SpacesRepository.runTouchByIdTransaction(
            tx,
            spaceId,
            operationUpdatedAt,
          )
      : undefined,
  );
  if (createResult.error) {
    return {
      error: createResult.error,
    };
  }

  const result: NotesCreationResult = {
    success: preparedToCreate.map((n, i) => ({
      id: n.id,
      tempId: toCreate[i]?.tempId,
    })),
  };

  return result;
}
