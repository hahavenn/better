import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

/**
 * Delete selected notes or every note in a workspace atomically.
 *
 * @param workspaceId - Workspace whose notes may be deleted
 * @param noteIds - Unique note ids to delete, or `null` to delete every note
 */
export default async function (
  workspaceId: DbWorkspace["id"],
  noteIds: readonly DbNote["id"][] | null,
) {
  const updatedAt = new Date().toISOString();

  return await NotesRepository.deleteMany(workspaceId, noteIds, (tx) =>
    WorkspacesRepository.runTouchByIdTransaction(tx, workspaceId, updatedAt),
  );
}
