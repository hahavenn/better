import type { NotesCopyResponse } from "~~/shared/apiResponses/workspaces/values/notes/copy.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Copy a note to another workspace.
 *
 * @param workspaceId - Source workspace id
 * @param noteId - Source note id
 * @param targetWorkspaceId - Target workspace id
 * @param Cookie - Authentication cookie
 * @returns Response status and parsed copy on success
 */
export default async function (
  workspaceId: string,
  noteId: string,
  targetWorkspaceId: string,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTES_ENDPOINTS.COPY(workspaceId, noteId),
    {
      body: JSON.stringify({
        targetWorkspaceId,
      }),
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );

  const body: NotesCopyResponse | null = response.ok
    ? await response.json()
    : null;

  return {
    body,
    status: response.status,
    statusText: response.statusText,
  };
}
