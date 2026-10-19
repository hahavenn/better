import type { NotesMoveResponse } from "~~/shared/apiResponses/workspaces/values/notes/move.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Move a note to another workspace.
 *
 * @param workspaceId - Source workspace id
 * @param noteId - Note id to move
 * @param targetWorkspaceId - Target workspace id
 * @param Cookie - Authentication cookie
 * @returns Response status and parsed moved note on success
 */
export default async function (
  workspaceId: string,
  noteId: string,
  targetWorkspaceId: string,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTES_ENDPOINTS.MOVE(workspaceId, noteId),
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

  const body: NotesMoveResponse | null = response.ok
    ? await response.json()
    : null;

  return {
    body,
    status: response.status,
    statusText: response.statusText,
  };
}
