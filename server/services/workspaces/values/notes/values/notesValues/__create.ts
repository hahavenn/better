import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type {
  NotesValuesCreationResult,
  NoteValueDataToCreate,
} from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import NotesValuesRepository from "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js";

import __prepareToCreate from "./__prepareToCreate.js";

/**
 * Create notes values
 *
 * @param toCreate - notes values to create
 *
 * @returns creation result (success with created ids mapped to tempIds) or repository error
 */
export default async function (toCreate: NoteValueDataToCreate[]): Promise<
  | NotesValuesCreationResult
  | {
      error: CustomErrorType;
    }
> {
  const preparedToCreate = __prepareToCreate(toCreate);

  const createResult = await NotesValuesRepository.create(preparedToCreate);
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
