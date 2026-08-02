import type {
  NoteDataToCreate,
  NotesCreationResult,
} from "~~/shared/types/notes.js";

import NotesRepository from "~~/server/repositories/notes/index.js";

import __prepareToCreate from "./__prepareToCreate.js";

/**
 * Create notes
 *
 * @param toCreate notes to create
 */
export default async function (toCreate: NoteDataToCreate[]) {
  const result: NotesCreationResult = {
    failed: [],
    success: [],
  };

  for (const n of toCreate) {
    // biome-ignore lint/performance/noAwaitInLoops: for DB operations safety
    const repoResult = await NotesRepository.create(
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
