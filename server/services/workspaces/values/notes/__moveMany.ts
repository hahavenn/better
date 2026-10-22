import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type {
  DbNote,
  DbNoteWithValues,
} from "~~/server/types/workspaces/values/notes/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

/**
 * Move selected notes or every note to another workspace atomically.
 *
 * @param sourceWorkspaceId - Workspace currently containing the notes
 * @param noteIds - Unique selected ids, or `null` for every source note
 * @param targetWorkspaceId - Workspace receiving the notes
 * @return Moved full notes in source display order or repository error
 */
export default async function (
  sourceWorkspaceId: DbWorkspace["id"],
  noteIds: readonly DbNote["id"][] | null,
  targetWorkspaceId: DbWorkspace["id"],
): Promise<
  | {
      data: DbNoteWithValues[];
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const updatedAt = new Date().toISOString();
  return await NotesRepository.moveMany(
    sourceWorkspaceId,
    noteIds,
    targetWorkspaceId,
    updatedAt,
    async (tx) => {
      await WorkspacesRepository.runTouchByIdTransaction(
        tx,
        sourceWorkspaceId,
        updatedAt,
      );
      await WorkspacesRepository.runTouchByIdTransaction(
        tx,
        targetWorkspaceId,
        updatedAt,
      );
    },
  );
}
