import type { WorkspaceCreationPreset } from "~/types/workspaces/creation.js";
import type { NoteBaseWithValues } from "~~/shared/types/workspaces/values/notes/index.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

/**
 * Build an independent workspace creation preset from one or several notes.
 *
 * @param noteOrNotes - Notes displayed in source order
 * @return Normalized Notes workspace creation preset
 */
export default function (
  noteOrNotes: NoteBaseWithValues | readonly NoteBaseWithValues[],
): WorkspaceCreationPreset {
  const notes: readonly NoteBaseWithValues[] = Array.isArray(noteOrNotes)
    ? noteOrNotes
    : [
        noteOrNotes as NoteBaseWithValues,
      ];

  return {
    type: WORKSPACE_TYPES.NOTES,
    values: notes.map((note) => ({
      afterId: null,
      canBeComplete: note.canBeComplete,
      createdAt: null,
      id: null,
      name: note.name,
      updatedAt: null,
      values: note.values.map((value) => ({
        complete: value.complete,
        createdAt: null,
        id: null,
        noteId: null,
        type: value.type,
        updatedAt: null,
        value: value.value,
      })),
      workspaceId: null,
    })),
  };
}
