import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Update note item
 *
 * Unlike `SpacesHelper.patch`, does not throw on non-2xx responses —
 * error cases are asserted through the returned status. `data` is not typed:
 * the helper is also used for invalid-payload error cases
 *
 * @param spaceId - id of the space containing the note
 * @param noteId - id of the note containing the note item
 * @param noteItemId - id of the note item to update
 * @param Cookie auth cookies for authenticated request
 * @param data - note item data to update
 */
export default async function (
  spaceId: string,
  noteId: string,
  noteItemId: string,
  Cookie: string,
  data: unknown,
) {
  const response = await ApiHelper.fetch(
    NOTE_ITEMS_ENDPOINTS.PATCH(spaceId, noteId, noteItemId),
    {
      body: JSON.stringify(data),
      headers: {
        Cookie,
      },
      method: "PATCH",
    },
  );

  return {
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
