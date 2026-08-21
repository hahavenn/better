import type {
  NotesValuesCreationResult,
  NoteValueDataToCreate,
} from "~~/shared/types/notesValues.js";

import NotesValuesRepository from "~~/server/repositories/notesValues/index.js";

import __prepareToCreate from "./__prepareToCreate.js";

/**
 * Create notes values
 *
 * @param toCreate notes values to create
 */
export default async function (toCreate: NoteValueDataToCreate[]) {
  const result: NotesValuesCreationResult = {
    failed: [],
    success: [],
  };

  for (const n of toCreate) {
    // for DB operations safety create one-by-one on loop
    // biome-ignore lint/performance/noAwaitInLoops: for DB operations safety
    const repoResult = await NotesValuesRepository.create(
      __prepareToCreate([
        n,
      ]),
    );

    if (repoResult.error) {
      result.failed.push({
        reason: repoResult.error.message,
        tempId: n.tempId,
      });
    } else {
      result.success.push({
        tempId: n.tempId,
      });
    }
  }

  return result;
}
