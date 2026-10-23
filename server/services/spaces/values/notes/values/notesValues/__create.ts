import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type {
  NotesValuesCreationResult,
  NoteValueDataToCreate,
} from "~~/shared/types/spaces/values/notes/values/notesValues.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";
import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";
import NotesValuesRepository from "~~/server/repositories/spaces/values/notes/values/notesValues/index.js";

import __prepareToCreate from "./__prepareToCreate.js";

/**
 * Create notes values
 *
 * @description
 * Cascades `updatedAt` up the hierarchy: the parent note(s) and space get
 * the same timestamp as the last created note value (one timestamp per operation)
 *
 * @param toCreate - notes values to create
 * @param spaceId - id of space the note belongs to
 *
 * @returns creation result (success with created ids mapped to tempIds) or repository error
 */
export default async function (
  toCreate: NoteValueDataToCreate[],
  spaceId: DbSpace["id"],
): Promise<
  | NotesValuesCreationResult
  | {
      error: CustomErrorType;
    }
> {
  const preparedToCreate = __prepareToCreate(toCreate);

  const operationUpdatedAt = preparedToCreate.at(-1)?.updatedAt;

  const createResult = await NotesValuesRepository.create(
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

  const result: NotesValuesCreationResult = {
    success: preparedToCreate.map((n, i) => ({
      id: n.id,
      tempId: toCreate[i]?.tempId,
    })),
  };

  return result;
}
