import type { NoteItemsMoveManyResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/moveMany.js";
import type { NoteItemDataToMoveMany } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/** Move selected note items to another or a generated note. */
export default async function (
  spaceId: string,
  noteId: string,
  data: NoteItemDataToMoveMany,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTE_ITEMS_ENDPOINTS.MOVE_MANY(spaceId, noteId),
    {
      body: JSON.stringify(data),
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );

  return {
    body: response.ok
      ? ((await response.json()) as NoteItemsMoveManyResponse)
      : null,
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
