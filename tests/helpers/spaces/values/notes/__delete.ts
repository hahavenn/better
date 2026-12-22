import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Delete note
 *
 * @param spaceId - id of the space containing the note
 * @param noteId - id of the note to delete
 * @param Cookie auth cookies for authenticated request
 */
export default async function (
  spaceId: string,
  noteId: string,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTES_ENDPOINTS.DELETE(spaceId, noteId),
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
