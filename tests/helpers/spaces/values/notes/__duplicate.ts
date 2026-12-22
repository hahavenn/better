import type { NotesDuplicateResponse } from "~~/shared/apiResponses/spaces/values/notes/duplicate.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Duplicate note
 *
 * @param spaceId - id of the space containing the note
 * @param noteId - id of the note to duplicate
 * @param Cookie auth cookies for authenticated request
 *
 * @returns response status with the created duplicate (parsed body on success)
 */
export default async function (
  spaceId: string,
  noteId: string,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTES_ENDPOINTS.DUPLICATE(spaceId, noteId),
    {
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );

  const body: NotesDuplicateResponse | null = response.ok
    ? await response.json()
    : null;

  return {
    body,
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
