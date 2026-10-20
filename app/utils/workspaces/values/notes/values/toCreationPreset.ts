import type { WorkspaceCreationPreset } from "~/types/workspaces/creation.js";
import type { NoteValueBase } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

/**
 * Build a new workspace preset containing one untitled note and value copy.
 *
 * @param noteValue - Source note value
 * @return Normalized Notes workspace creation preset
 */
export default function (noteValue: NoteValueBase): WorkspaceCreationPreset {
  return {
    type: WORKSPACE_TYPES.NOTES,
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
        workspaceId: null,
      },
    ],
  };
}
