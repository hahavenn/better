import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.ts";
import type { NoteItemDataToUpdate } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";
import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";
import NoteItemsRepository from "~~/server/repositories/spaces/values/notes/items/noteItems/index.js";

/**
 * Update note item by id
 *
 * @description
 * Sets `updatedAt` to the client-provided value or to the current time and
 * cascades it up the hierarchy: the parent note and space get the same
 * timestamp (one timestamp per operation)
 *
 * @param noteItemId - id of note item to update
 * @param toUpdate - note item data to update
 * @param noteId - id of note the value belongs to
 * @param spaceId - id of space the note belongs to
 */
export default async function (
  noteItemId: DbNoteItem["id"],
  toUpdate: NoteItemDataToUpdate,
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
  if (toUpdate.type !== undefined) {
    const current = await NoteItemsRepository.getById(noteItemId);
    if (current.error) {
      return {
        error: current.error,
      };
    }
    if (current.data?.type !== toUpdate.type) {
      return {
        error: CustomError.create({
          code: CustomError.codes.NOT_FOUND,
          message: "Item type cannot be changed",
        }),
      };
    }
  }
  const updatedAt = toUpdate.updatedAt ?? new Date().toISOString();

  return await NoteItemsRepository.updateById(
    noteItemId,
    {
      ...toUpdate,
      updatedAt,
    },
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
