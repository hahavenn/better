import type { NotesValuesCopyResponse } from "~~/shared/apiResponses/workspaces/values/notes/values/notesValues/copy.js";
import type { NoteValueDataToCopy } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Copy a note value to another note.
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
  target: NoteValueDataToCopy,
) {
  const response = await ApiHelper.fetch(
    NOTES_VALUES_ENDPOINTS.COPY(workspaceId, noteId, noteValueId),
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
      ? ((await response.json()) as NotesValuesCopyResponse)
      : null,
    status: response.status,
    statusText: response.statusText,
  };
}
