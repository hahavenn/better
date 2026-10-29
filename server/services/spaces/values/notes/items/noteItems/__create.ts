import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type {
  NoteItemDataToCreate,
  NoteItemsCreationResult,
} from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";
import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";
import NoteItemsRepository from "~~/server/repositories/spaces/values/notes/items/noteItems/index.js";

import __prepareToCreate from "./__prepareToCreate.js";

/**
 * Create note items
 *
 * @description
 * Cascades `updatedAt` up the hierarchy: the parent note(s) and space get
 * the same timestamp as the last created note item (one timestamp per operation)
 *
 * @param toCreate - note items to create
 * @param spaceId - id of space the note belongs to
 *
 * @returns creation result (success with created ids mapped to tempIds) or repository error
 */
export default async function (
  toCreate: NoteItemDataToCreate[],
  spaceId: DbSpace["id"],
): Promise<
  | NoteItemsCreationResult
  | {
      error: CustomErrorType;
    }
> {
  const preparedToCreate = __prepareToCreate(toCreate);

  const operationUpdatedAt = preparedToCreate.at(-1)?.updatedAt;

  const createResult = await NoteItemsRepository.create(
    preparedToCreate,
    operationUpdatedAt
      ? async (tx) => {
          const noteIds = [
            ...new Set(preparedToCreate.map((v) => v.noteId)),
          ];
          await NotesRepository.runTouchByIdsTransaction(
            tx,
            noteIds,
            operationUpdatedAt,
          );
          await SpacesRepository.runTouchByIdTransaction(
            tx,
            spaceId,
            operationUpdatedAt,
          );
        }
      : undefined,
  );
  if (createResult.error) {
    return {
      error: createResult.error,
    };
  }

  const result: NoteItemsCreationResult = {
    success: preparedToCreate.map((n, i) => ({
      id: n.id,
      tempId: toCreate[i]?.tempId,
    })),
  };

  return result;
}
