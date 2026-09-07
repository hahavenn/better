import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type {
  NoteDataToCreate,
  NotesCreationResult,
} from "~~/shared/types/workspaces/values/notes/index.js";

import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

import __prepareToCreate from "./__prepareToCreate.js";

/**
 * Create notes
 *
 * @param toCreate - notes to create
 *
 * @returns creation result (success with created ids mapped to tempIds) or repository error
 */
export default async function (toCreate: NoteDataToCreate[]): Promise<
  | NotesCreationResult
  | {
      error: CustomErrorType;
    }
> {
  const preparedToCreate = await __prepareToCreate(toCreate);

  const createResult = await NotesRepository.create(preparedToCreate);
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
