import type { NoteItemIdsToDelete } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/** Delete selected note items from one note. */
export default async function (
  spaceId: string,
  noteId: string,
  noteItemIds: NoteItemIdsToDelete,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTE_ITEMS_ENDPOINTS.DELETE_MANY(spaceId, noteId),
    {
      body: JSON.stringify(noteItemIds),
      headers: {
        Cookie,
      },
      method: "DELETE",
    },
  );

  return {
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
