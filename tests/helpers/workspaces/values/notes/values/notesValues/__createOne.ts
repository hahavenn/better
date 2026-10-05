import type { NotesValuesCreateResponse } from "~~/shared/apiResponses/workspaces/values/notes/values/notesValues/create.js";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

import __createBaseData from "./__createBaseData.js";

/**
 * Create a single note value with base data in the given note
 *
 * `value` defaults to a generated unique string
 *
 * @param workspaceId id of workspace containing the note
 * @param noteId id of note to create value in
 * @param Cookie auth cookies for authenticated request
 * @param valueData optional overrides for base note value data
 *
 * @returns id of the created note value
 */
export default async function (
  workspaceId: Parameters<typeof NOTES_VALUES_ENDPOINTS.CREATE>[0],
  noteId: Parameters<typeof NOTES_VALUES_ENDPOINTS.CREATE>[1],
  Cookie: string,
  valueData?: Parameters<typeof __createBaseData>[1],
) {
  const noteValueToCreate = __createBaseData(noteId, {
    value: ApiHelper.generate(),
    ...valueData,
  });

  const response = await ApiHelper.fetch(
    NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
    {
      body: JSON.stringify([
        noteValueToCreate,
      ]),
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );
  if (!response.ok) {
    throw new Error(response.statusText);
  }

  const body: NotesValuesCreateResponse = await response.json();

  const createdNoteValue = body.success[0];
  if (!createdNoteValue) {
    throw new Error("Note value not created");
  }

  return createdNoteValue.id;
}
