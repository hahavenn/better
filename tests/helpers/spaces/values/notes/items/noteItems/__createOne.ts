import type { NoteItemsCreateResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/create.js";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

import __createBaseData from "./__createBaseData.js";

/**
 * Create a single note item with base data in the given note
 *
 * `value` defaults to a generated unique string
 *
 * @param spaceId id of space containing the note
 * @param noteId id of note to create value in
 * @param Cookie auth cookies for authenticated request
 * @param valueData optional overrides for base note item data
 *
 * @returns id of the created note item
 */
export default async function (
  spaceId: Parameters<typeof NOTE_ITEMS_ENDPOINTS.CREATE>[0],
  noteId: Parameters<typeof NOTE_ITEMS_ENDPOINTS.CREATE>[1],
  Cookie: string,
  valueData?: Parameters<typeof __createBaseData>[1],
) {
  const noteItemToCreate = __createBaseData(noteId, {
    value: ApiHelper.generate(),
    ...valueData,
  });

  const response = await ApiHelper.fetch(
    NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
    {
      body: JSON.stringify([
        noteItemToCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );
  if (!response.ok) {
    throw new Error(response.statusMessage ?? `HTTP ${response.status}`);
  }

  const body: NoteItemsCreateResponse = await response.json();

  const createdNoteItem = body.success[0];
  if (!createdNoteItem) {
    throw new Error("Note item not created");
  }

  return createdNoteItem.id;
}
