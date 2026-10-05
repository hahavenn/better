import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Delete note
 *
 * @param workspaceId - id of the workspace containing the note
 * @param noteId - id of the note to delete
 * @param Cookie auth cookies for authenticated request
 */
export default async function (
  workspaceId: string,
  noteId: string,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTES_ENDPOINTS.DELETE(workspaceId, noteId),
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
