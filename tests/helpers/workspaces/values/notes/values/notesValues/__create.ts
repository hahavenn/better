import type { NoteValueDataToCreate } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Create note values with valid data in the given note
 *
 * @param workspaceId id of workspace containing the note
 * @param noteId id of note to create values in
 * @param Cookie auth cookies for authenticated request
 * @param noteValuesToCreate list of valid note values to create
 *
 * @returns status and creation result (created ids mapped to tempIds)
 */
export default async function (
  workspaceId: Parameters<typeof NOTES_VALUES_ENDPOINTS.CREATE>[0],
  noteId: Parameters<typeof NOTES_VALUES_ENDPOINTS.CREATE>[1],
  Cookie: string,
  noteValuesToCreate: NoteValueDataToCreate[],
) {
  const response = await ApiHelper.fetch(
    NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
    {
      body: JSON.stringify(noteValuesToCreate),
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );
  if (!response.ok) {
    throw new Error(response.statusText);
  }

  return response;
}
