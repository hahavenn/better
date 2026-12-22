import type { NotesMoveResponse } from "~~/shared/apiResponses/spaces/values/notes/move.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Move a note to another space.
 *
 * @param spaceId - Source space id
 * @param noteId - Note id to move
 * @param targetSpaceId - Target space id
 * @param Cookie - Authentication cookie
 * @returns Response status and parsed moved note on success
 */
export default async function (
  spaceId: string,
  noteId: string,
  targetSpaceId: string,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTES_ENDPOINTS.MOVE(spaceId, noteId),
    {
      body: JSON.stringify({
        targetSpaceId,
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
    statusMessage: response.statusMessage,
  };
}
