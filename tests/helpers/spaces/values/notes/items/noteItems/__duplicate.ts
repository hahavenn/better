import type { NoteItemsDuplicateResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/duplicate.js";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Duplicate note item
 *
 * @param spaceId - id of the space containing the note
 * @param noteId - id of the note containing the note item
 * @param noteItemId - id of the note item to duplicate
 * @param Cookie auth cookies for authenticated request
 *
 * @returns response status with the created duplicate (parsed body on success)
 */
export default async function (
  spaceId: string,
  noteId: string,
  noteItemId: string,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    NOTE_ITEMS_ENDPOINTS.DUPLICATE(spaceId, noteId, noteItemId),
    {
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );

  const body: NoteItemsDuplicateResponse | null = response.ok
    ? await response.json()
    : null;

  return {
    body,
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
