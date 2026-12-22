import type { NoteItemsMoveResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/move.js";
import type { NoteItemDataToMove } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Move a note item to another or a new note.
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
  target: NoteItemDataToMove,
) {
  const response = await ApiHelper.fetch(
    NOTE_ITEMS_ENDPOINTS.MOVE(spaceId, noteId, noteItemId),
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
      ? ((await response.json()) as NoteItemsMoveResponse)
      : null,
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
