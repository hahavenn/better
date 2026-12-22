import type { NoteItemsCopyManyResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/copyMany.js";
import type { NoteItemDataToCopyMany } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/** Copy selected note items to another note. */
export default async function (
  spaceId: string,
  noteId: string,
  data: NoteItemDataToCopyMany,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTE_ITEMS_ENDPOINTS.COPY_MANY(spaceId, noteId),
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
      ? ((await response.json()) as NoteItemsCopyManyResponse)
      : null,
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
