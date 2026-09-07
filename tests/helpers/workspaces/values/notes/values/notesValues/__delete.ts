import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Delete note value
 *
 * @param workspaceId - id of the workspace containing the note
 * @param noteId - id of the note containing the note value
 * @param noteValueId - id of the note value to delete
 * @param Cookie auth cookies for authenticated request
 */
export default async function (
  workspaceId: string,
  noteId: string,
  noteValueId: string,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTES_VALUES_ENDPOINTS.DELETE(workspaceId, noteId, noteValueId),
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
