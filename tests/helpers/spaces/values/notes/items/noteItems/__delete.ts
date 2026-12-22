import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Delete note item
 *
 * @param spaceId - id of the space containing the note
 * @param noteId - id of the note containing the note item
 * @param noteItemId - id of the note item to delete
 * @param Cookie auth cookies for authenticated request
 */
export default async function (
  spaceId: string,
  noteId: string,
  noteItemId: string,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTE_ITEMS_ENDPOINTS.DELETE(spaceId, noteId, noteItemId),
    {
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
