import type { SpaceCreationPreset } from "~/types/spaces/creation.js";
import type { NoteValueBase } from "~~/shared/types/spaces/values/notes/values/notesValues.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

/**
 * Build a new space preset containing one untitled note and value copy.
 *
 * @param noteValue - Source note value
 * @return Normalized Notes space creation preset
 */
export default function (noteValue: NoteValueBase): SpaceCreationPreset {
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
        values: [
          {
            complete: false,
            createdAt: null,
            id: null,
            noteId: null,
            type: noteValue.type,
            updatedAt: null,
            value: noteValue.value,
          },
        ],
        spaceId: null,
      },
    ],
  };
}
