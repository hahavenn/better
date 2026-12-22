import type { NotesCopyResponse } from "~~/shared/apiResponses/spaces/values/notes/copy.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Copy a note to another space.
 *
 * @param spaceId - Source space id
 * @param noteId - Source note id
 * @param targetSpaceId - Target space id
 * @param Cookie - Authentication cookie
 * @returns Response status and parsed copy on success
 */
export default async function (
  spaceId: string,
  noteId: string,
  targetSpaceId: string,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTES_ENDPOINTS.COPY(spaceId, noteId),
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

  const body: NotesCopyResponse | null = response.ok
    ? await response.json()
    : null;

  return {
    body,
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
