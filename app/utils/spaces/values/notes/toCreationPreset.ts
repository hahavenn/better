import type { SpaceCreationPreset } from "~/types/spaces/creation.js";
import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

/**
 * Build an independent space creation preset from one or several notes.
 *
 * @param noteOrNotes - Notes displayed in source order
 *
 * @return Normalized Notes space creation preset
 */
export default function (
  noteOrNotes: NoteBaseWithItems | readonly NoteBaseWithItems[],
): Extract<
  SpaceCreationPreset,
  {
    type: typeof SPACE_TYPES.NOTES;
  }
> {
  const notes: readonly NoteBaseWithItems[] = Array.isArray(noteOrNotes)
    ? noteOrNotes
    : [
        noteOrNotes as NoteBaseWithItems,
      ];

  return {
    type: SPACE_TYPES.NOTES,
    values: notes.map((note) => ({
      afterId: null,
      canBeComplete: note.canBeComplete,
      palette: note.palette,
      createdAt: null,
      id: null,
      name: note.name,
      updatedAt: null,
      items: note.items.map((item) => ({
        complete: item.complete,
        createdAt: null,
        id: null,
        noteId: null,
        type: item.type,
        updatedAt: null,
        file: item.file,
        fileId: item.fileId,
        value: item.value,
      })),
      spaceId: null,
    })),
  };
}
