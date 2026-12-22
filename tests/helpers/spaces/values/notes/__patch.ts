import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Update note
 *
 * Unlike `SpacesHelper.patch`, does not throw on non-2xx responses —
 * error cases are asserted through the returned status. `data` is not typed:
 * the helper is also used for invalid-payload error cases
 *
 * @param spaceId - id of the space containing the note
 * @param noteId - id of the note to update
 * @param Cookie auth cookies for authenticated request
 * @param data - note data to update
 */
export default async function (
  spaceId: string,
  noteId: string,
  Cookie: string,
  data: unknown,
) {
  const response = await ApiHelper.fetch(
    NOTES_ENDPOINTS.PATCH(spaceId, noteId),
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
