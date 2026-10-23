import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Delete note value
 *
 * @param spaceId - id of the space containing the note
 * @param noteId - id of the note containing the note value
 * @param noteValueId - id of the note value to delete
 * @param Cookie auth cookies for authenticated request
 */
export default async function (
  spaceId: string,
  noteId: string,
  noteValueId: string,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTES_VALUES_ENDPOINTS.DELETE(spaceId, noteId, noteValueId),
    {
      headers: {
        Cookie,
      },
      method: "DELETE",
    },
  );

  return {
    status: response.status,
    statusText: response.statusText,
  };
}
