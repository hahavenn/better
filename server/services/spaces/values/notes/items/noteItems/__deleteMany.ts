import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";
import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";
import NoteItemsRepository from "~~/server/repositories/spaces/values/notes/items/noteItems/index.js";

/** Delete selected note items atomically. */
export default async function (
  spaceId: DbSpace["id"],
  noteId: DbNote["id"],
  noteItemIds: readonly DbNoteItem["id"][],
) {
  const updatedAt = new Date().toISOString();
  return await NoteItemsRepository.deleteMany(
    noteId,
    noteItemIds,
    async (tx) => {
      await NotesRepository.runTouchByIdsTransaction(
        tx,
        [
          noteId,
        ],
        updatedAt,
      );
      await SpacesRepository.runTouchByIdTransaction(tx, spaceId, updatedAt);
    },
  );
}
