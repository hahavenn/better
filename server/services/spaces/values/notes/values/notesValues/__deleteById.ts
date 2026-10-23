import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { DbNoteValue } from "~~/server/types/spaces/values/notes/values/notesValues.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";
import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";
import NotesValuesRepository from "~~/server/repositories/spaces/values/notes/values/notesValues/index.js";

/**
 * Delete note value by id
 *
 * @description
 * Cascades `updatedAt` up the hierarchy: there is no request body on delete,
 * so the parent note and space timestamp is the current time (one
 * timestamp per operation)
 *
 * @param noteValueId - id of note value to delete
 * @param noteId - id of note the value belongs to
 * @param spaceId - id of space the note belongs to
 */
export default async function (
  noteValueId: DbNoteValue["id"],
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

  return await NotesValuesRepository.deleteById(noteValueId, async (tx) => {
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
