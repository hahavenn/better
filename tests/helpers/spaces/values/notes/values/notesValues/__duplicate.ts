import type { NotesValuesDuplicateResponse } from "~~/shared/apiResponses/spaces/values/notes/values/notesValues/duplicate.js";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Duplicate note value
 *
 * @param spaceId - id of the space containing the note
 * @param noteId - id of the note containing the note value
 * @param noteValueId - id of the note value to duplicate
 * @param Cookie auth cookies for authenticated request
 *
 * @returns response status with the created duplicate (parsed body on success)
 */
export default async function (
  spaceId: string,
  noteId: string,
  noteValueId: string,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTES_VALUES_ENDPOINTS.DUPLICATE(spaceId, noteId, noteValueId),
    {
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );

  const body: NotesValuesDuplicateResponse | null = response.ok
    ? await response.json()
    : null;

  return {
    body,
    status: response.status,
    statusText: response.statusText,
  };
}
