import type { NotesValuesMoveResponse } from "~~/shared/apiResponses/workspaces/values/notes/values/notesValues/move.js";
import type { NoteValueDataToMove } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Move a note value to another or a new note.
 *
 * @param workspaceId - Source workspace id
 * @param noteId - Source note id
 * @param noteValueId - Source value id
 * @param Cookie - Authentication cookie
 * @param target - Destination ids
 * @return Response status and parsed body on success
 */
export default async function (
  workspaceId: string,
  noteId: string,
  noteValueId: string,
  Cookie: string,
  target: NoteValueDataToMove,
) {
  const response = await ApiHelper.fetch(
    NOTES_VALUES_ENDPOINTS.MOVE(workspaceId, noteId, noteValueId),
    {
      body: JSON.stringify(target),
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );

  return {
    body: response.ok
      ? ((await response.json()) as NotesValuesMoveResponse)
      : null,
    status: response.status,
    statusText: response.statusText,
  };
}
