import type { NoteIdsToDelete } from "~~/shared/types/spaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Delete selected notes or every note in a space.
 *
 * @param spaceId - Id of the space containing the notes
 * @param noteIds - Selected ids, or `null` for the explicit delete-all mode
 * @param Cookie - Auth cookies for the request
 */
export default async function (
  spaceId: string,
  noteIds: NoteIdsToDelete | null,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    noteIds === null
      ? NOTES_ENDPOINTS.DELETE_ALL(spaceId)
      : NOTES_ENDPOINTS.DELETE_MANY(spaceId),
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
    statusMessage: response.statusMessage,
  };
}
