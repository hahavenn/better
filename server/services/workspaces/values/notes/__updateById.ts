import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.ts";
import type { NoteDataToUpdate } from "~~/shared/types/workspaces/values/notes/index.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

/**
 * Update note by id
 *
 * @description
 * Sets `updatedAt` to the client-provided value or to the current time and
 * cascades it up the hierarchy: the parent workspace gets the same timestamp
 * (one timestamp per operation)
 *
 * @param noteId - id of note to update
 * @param toUpdate - note data to update
 * @param workspaceId - id of workspace the note belongs to
 */
export default async function (
  noteId: DbNote["id"],
  toUpdate: NoteDataToUpdate,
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

  return await NotesRepository.updateById(
    noteId,
    {
      ...toUpdate,
      updatedAt,
    },
    (tx) =>
      WorkspacesRepository.runTouchByIdTransaction(tx, workspaceId, updatedAt),
  );
}
