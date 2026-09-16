import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.ts";
import type { NoteValueDataToUpdate } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";
import NotesValuesRepository from "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js";

/**
 * Update note value by id
 *
 * @description
 * Sets `updatedAt` to the client-provided value or to the current time and
 * cascades it up the hierarchy: the parent note and workspace get the same
 * timestamp (one timestamp per operation)
 *
 * @param noteValueId - id of note value to update
 * @param toUpdate - note value data to update
 * @param noteId - id of note the value belongs to
 * @param workspaceId - id of workspace the note belongs to
 */
export default async function (
  noteValueId: DbNoteValue["id"],
  toUpdate: NoteValueDataToUpdate,
  noteId: DbNote["id"],
  workspaceId: DbWorkspace["id"],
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
  const updatedAt = toUpdate.updatedAt ?? new Date().toISOString();

  return await NotesValuesRepository.updateById(
    noteValueId,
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
      await WorkspacesRepository.runTouchByIdTransaction(
        tx,
        workspaceId,
        updatedAt,
      );
    },
  );
}
