import { v4 } from "uuid";

import type {
  DbNote,
  DbNoteWithValues,
} from "~~/server/types/workspaces/values/notes/index.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

import NotesValuesService from "~~/server/services/workspaces/values/notes/values/notesValues/index.js";

/**
 * Note data to prepare with optional `tempId` (on note and its values)
 */
type NoteToPrepare = Omit<DbNote, "id"> & {
  tempId?: string | undefined;
  values: (Omit<DbNoteValue, "id" | "noteId"> & {
    tempId?: string | undefined;
  })[];
};

/**
 * Prepare notes and values for creation
 *
 * `tempId` is stripped here (from notes and their values), so it never reaches the database
 *
 * @param toCreate - data to prepare
 * @returns prepared notes and notesValues to create (same order as `toCreate`)
 */
export default async function (
  toCreate: NoteToPrepare[],
): Promise<DbNoteWithValues[]> {
  // For 'afterId' notes order
  let lastNoteId: string | undefined;

  const notesToInsert: DbNoteWithValues[] = [];

  for (const n of toCreate) {
    const { tempId: _tempId, ...noteData } = n;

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
      ...noteData,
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
