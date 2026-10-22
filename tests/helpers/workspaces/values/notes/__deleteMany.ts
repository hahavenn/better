import type { NoteIdsToDelete } from "~~/shared/types/workspaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Delete selected notes or every note in a workspace.
 *
 * @param workspaceId - Id of the workspace containing the notes
 * @param noteIds - Selected ids, or `null` for the explicit delete-all mode
 * @param Cookie - Auth cookies for the request
 */
export default async function (
  workspaceId: string,
  noteIds: NoteIdsToDelete | null,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    noteIds === null
      ? NOTES_ENDPOINTS.DELETE_ALL(workspaceId)
      : NOTES_ENDPOINTS.DELETE_MANY(workspaceId),
    {
      ...(noteIds === null
        ? {}
        : {
            body: JSON.stringify(noteIds),
          }),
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
