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

  // For 'afterId' notes order
  let lastNoteId: string | undefined;

  for (const n of toCreate) {
    let afterIdNoteNotExist = false;
    // check for existing note with provided afterId in DB
    if (n.afterId) {
      // biome-ignore lint/performance/noAwaitInLoops: needed to be checked
      const isExistResult = await NotesRepository.getById(n.afterId, [
        "id",
      ]);
      if (!isExistResult.data) {
        afterIdNoteNotExist = true;
      }
    }

    const preparedToCreate = __prepareToCreate([
      {
        ...n,
        afterId: afterIdNoteNotExist
          ? (lastNoteId ?? null)
          : (n.afterId ?? lastNoteId ?? null),
      },
    ]);

    lastNoteId = preparedToCreate.notes[0]?.id;

    // for DB operations safety create one-by-one on loop
    const repoResult = await NotesRepository.create(preparedToCreate);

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
