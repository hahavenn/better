import type { WorkspaceCreationPreset } from "~/types/workspaces/creation.js";
import type { NoteBaseWithValues } from "~~/shared/types/workspaces/values/notes/index.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

/**
 * Build an independent workspace creation preset from a note.
 *
 * @param note - Note displayed in the source workspace
 * @return Normalized Notes workspace creation preset
 */
export default function (note: NoteBaseWithValues): WorkspaceCreationPreset {
  return {
    type: WORKSPACE_TYPES.NOTES,
    values: [
      {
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
      },
    ],
  };
}
