import { v4 } from "uuid";

import type { DbNote, DbNoteWithValues } from "~~/server/types/notes.js";
import type { DbNoteValue } from "~~/server/types/notesValues.js";

import NotesRepository from "~~/server/repositories/notes/index.js";

import NotesValuesService from "../notesValues/index.js";

/**
 * Prepare notes and values for creation
 *
 * @param toCreate - data to prepare
 * @returns prepared notes and notesValues to create
 */
export default async function (
  toCreate: (Omit<DbNote, "id"> & {
    values: Omit<DbNoteValue, "id" | "noteId">[];
  })[],
): Promise<DbNoteWithValues[]> {
  // For 'afterId' notes order
  let lastNoteId: string | undefined;

  const notesToInsert: DbNoteWithValues[] = [];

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

    const noteId = v4();

    notesToInsert.push({
      ...n,
      afterId: afterIdNoteNotExist
        ? (lastNoteId ?? null)
        : (n.afterId ?? lastNoteId ?? null),
      id: noteId,
      values: NotesValuesService.prepareToCreate(
        n.values.map((v) => ({
          ...v,
          noteId,
        })),
      ),
    });

    lastNoteId ??= noteId;
  }

  return notesToInsert;
}
