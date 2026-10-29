import type { SpaceCreationPreset } from "~/types/spaces/creation.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

/**
 * Build a new space preset containing one untitled note and item copy.
 *
 * @param noteItem - Source note item
 * @return Normalized Notes space creation preset
 */
export default function (noteItem: NoteItemBase): SpaceCreationPreset {
  return {
    type: SPACE_TYPES.NOTES,
    values: [
      {
        afterId: null,
        canBeComplete: false,
        createdAt: null,
        id: null,
        name: null,
        updatedAt: null,
        items: [
          {
            complete: false,
            createdAt: null,
            id: null,
            noteId: null,
            type: noteItem.type,
            updatedAt: null,
            value: noteItem.value,
          },
        ],
        spaceId: null,
      },
    ],
  };
}
