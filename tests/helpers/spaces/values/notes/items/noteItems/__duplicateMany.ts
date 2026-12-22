import type { NoteItemsDuplicateManyResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/duplicateMany.js";
import type { NoteItemIdsToDuplicate } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/** Duplicate selected note items in their source note. */
export default async function (
  spaceId: string,
  noteId: string,
  noteItemIds: NoteItemIdsToDuplicate,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTE_ITEMS_ENDPOINTS.DUPLICATE_MANY(spaceId, noteId),
    {
      body: JSON.stringify(noteItemIds),
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );

  return {
    body: response.ok
      ? ((await response.json()) as NoteItemsDuplicateManyResponse)
      : null,
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
