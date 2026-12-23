import type { SpaceCreationPreset } from "~/types/spaces/creation.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

/**
 * Build a new space preset containing one untitled note and item copies.
 *
 * @param noteItems - Source note item or items
 *
 * @return Normalized Notes space creation preset
 */
export default function (
  noteItems: NoteItemBase | readonly NoteItemBase[],
): Extract<
  SpaceCreationPreset,
  {
    type: typeof SPACE_TYPES.NOTES;
  }
> {
  const sourceItems: readonly NoteItemBase[] = Array.isArray(noteItems)
    ? noteItems
    : [
        noteItems as NoteItemBase,
      ];

  return {
    type: SPACE_TYPES.NOTES,
    values: [
      {
        afterId: null,
        canBeComplete: false,
        palette: null,
        createdAt: null,
        id: null,
        name: null,
        updatedAt: null,
        items: sourceItems.map((noteItem) => ({
          complete: false,
          createdAt: null,
          id: null,
          noteId: null,
          type: noteItem.type,
          updatedAt: null,
          file: noteItem.file,
          fileId: noteItem.fileId,
          value: noteItem.value,
        })),
        spaceId: null,
      },
    ],
  };
}
