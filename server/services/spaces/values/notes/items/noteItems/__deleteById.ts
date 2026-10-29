import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";
import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";
import NoteItemsRepository from "~~/server/repositories/spaces/values/notes/items/noteItems/index.js";

/**
 * Delete note item by id
 *
 * @description
 * Cascades `updatedAt` up the hierarchy: there is no request body on delete,
 * so the parent note and space timestamp is the current time (one
 * timestamp per operation)
 *
 * @param noteItemId - id of note item to delete
 * @param noteId - id of note the value belongs to
 * @param spaceId - id of space the note belongs to
 */
export default async function (
  noteItemId: DbNoteItem["id"],
  noteId: DbNote["id"],
  spaceId: DbSpace["id"],
): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: {
        success: true;
      };
      error?: never;
    }
> {
  const updatedAt = new Date().toISOString();

  return await NoteItemsRepository.deleteById(noteItemId, async (tx) => {
    await NotesRepository.runTouchByIdsTransaction(
      tx,
      [
        noteId,
      ],
      updatedAt,
    );
    await SpacesRepository.runTouchByIdTransaction(tx, spaceId, updatedAt);
  });
}
