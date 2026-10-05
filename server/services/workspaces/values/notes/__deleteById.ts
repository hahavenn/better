import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.ts";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

/**
 * Delete note by id with all related note's data
 *
 * @description
 * Cascades `updatedAt` up the hierarchy: there is no request body on delete,
 * so the parent workspace (and the deleted note) timestamp is the current time
 * (one timestamp per operation)
 *
 * @param noteId - id of note to delete
 * @param workspaceId - id of workspace the note belongs to
 */
export default async function (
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
  const updatedAt = new Date().toISOString();

  return await NotesRepository.deleteById(noteId, (tx) =>
    WorkspacesRepository.runTouchByIdTransaction(tx, workspaceId, updatedAt),
  );
}
