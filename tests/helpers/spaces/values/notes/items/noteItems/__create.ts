import type { NoteItemDataToCreate } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Create note items with valid data in the given note
 *
 * @param spaceId id of space containing the note
 * @param noteId id of note to create items in
 * @param Cookie auth cookies for authenticated request
 * @param noteItemsToCreate list of valid note items to create
 *
 * @returns status and creation result (created ids mapped to tempIds)
 */
export default async function (
  spaceId: Parameters<typeof NOTE_ITEMS_ENDPOINTS.CREATE>[0],
  noteId: Parameters<typeof NOTE_ITEMS_ENDPOINTS.CREATE>[1],
  Cookie: string,
  noteItemsToCreate: NoteItemDataToCreate[],
) {
  const response = await ApiHelper.fetch(
    NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
    {
      body: JSON.stringify(noteItemsToCreate),
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );
  if (!response.ok) {
    throw new Error(response.statusMessage ?? `HTTP ${response.status}`);
  }

  return response;
}
