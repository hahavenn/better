import type { NotesValuesCopyResponse } from "~~/shared/apiResponses/spaces/values/notes/values/notesValues/copy.js";
import type { NoteValueDataToCopy } from "~~/shared/types/spaces/values/notes/values/notesValues.js";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Copy a note value to another note.
 *
 * @param spaceId - Source space id
 * @param noteId - Source note id
 * @param noteValueId - Source value id
 * @param Cookie - Authentication cookie
 * @param target - Destination ids
 * @return Response status and parsed body on success
 */
export default async function (
  spaceId: string,
  noteId: string,
  noteValueId: string,
  Cookie: string,
  target: NoteValueDataToCopy,
) {
  const response = await ApiHelper.fetch(
    NOTES_VALUES_ENDPOINTS.COPY(spaceId, noteId, noteValueId),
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
