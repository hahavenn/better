import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { NoteChecklistUpdateMode } from "~~/server/types/workspaces/values/notes/index.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";
import NotesValuesRepository from "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js";

/**
 * Set checklist mode for selected notes or every note atomically.
 *
 * @param workspaceId - Workspace containing the notes
 * @param mode - Selected per-note updates or an explicit all-mode target
 */
export default async function (
  workspaceId: DbWorkspace["id"],
  mode: NoteChecklistUpdateMode,
) {
  const updatedAt = new Date().toISOString();

  return await NotesRepository.setChecklist(
    workspaceId,
    mode,
    updatedAt,
    async (tx, disabledIds) => {
      const resetResult =
        await NotesValuesRepository.runResetCompleteByNoteIdsTransaction(
          tx,
          disabledIds,
          updatedAt,
        );
      if (resetResult.error) {
        throw resetResult.error;
      }

      await WorkspacesRepository.runTouchByIdTransaction(
        tx,
        workspaceId,
        updatedAt,
      );
    },
  );
}
