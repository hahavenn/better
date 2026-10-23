import type { SpaceCreationPreset } from "~/types/spaces/creation.js";
import type { NoteBaseWithValues } from "~~/shared/types/spaces/values/notes/index.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

/**
 * Build an independent space creation preset from one or several notes.
 *
 * @param noteOrNotes - Notes displayed in source order
 * @return Normalized Notes space creation preset
 */
export default function (
  noteOrNotes: NoteBaseWithValues | readonly NoteBaseWithValues[],
): SpaceCreationPreset {
  const notes: readonly NoteBaseWithValues[] = Array.isArray(noteOrNotes)
    ? noteOrNotes
    : [
        noteOrNotes as NoteBaseWithValues,
      ];

  return {
    type: SPACE_TYPES.NOTES,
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
      spaceId: null,
    })),
  };
}
