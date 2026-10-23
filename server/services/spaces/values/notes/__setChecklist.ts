import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { NoteChecklistUpdateMode } from "~~/server/types/spaces/values/notes/index.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";
import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";
import NotesValuesRepository from "~~/server/repositories/spaces/values/notes/values/notesValues/index.js";

/**
 * Set checklist mode for selected notes or every note atomically.
 *
 * @param spaceId - Space containing the notes
 * @param mode - Selected per-note updates or an explicit all-mode target
 */
export default async function (
  spaceId: DbSpace["id"],
  mode: NoteChecklistUpdateMode,
) {
  const updatedAt = new Date().toISOString();

  return await NotesRepository.setChecklist(
    spaceId,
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

      await SpacesRepository.runTouchByIdTransaction(tx, spaceId, updatedAt);
    },
  );
}
