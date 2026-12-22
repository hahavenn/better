import type { NoteItemsCopyResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/copy.js";
import type { NoteItemDataToCopy } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Copy a note item to another note.
 *
 * @param spaceId - Source space id
 * @param noteId - Source note id
 * @param noteItemId - Source value id
 * @param Cookie - Authentication cookie
 * @param target - Destination ids
 * @return Response status and parsed body on success
 */
export default async function (
  spaceId: string,
  noteId: string,
  noteItemId: string,
  Cookie: string,
  target: NoteItemDataToCopy,
) {
  const response = await ApiHelper.fetch(
    NOTE_ITEMS_ENDPOINTS.COPY(spaceId, noteId, noteItemId),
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
      ? ((await response.json()) as NoteItemsCopyResponse)
      : null,
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
