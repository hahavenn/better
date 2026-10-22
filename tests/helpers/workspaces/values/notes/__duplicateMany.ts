import type { NotesDuplicateManyResponse } from "~~/shared/apiResponses/workspaces/values/notes/duplicateMany.js";
import type { NoteIdsToDuplicate } from "~~/shared/types/workspaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Duplicate selected notes or every note in a workspace.
 *
 * @param workspaceId - Id of the workspace containing the notes
 * @param noteIds - Selected ids, or `null` for the explicit duplicate-all mode
 * @param Cookie - Auth cookies for the request
 *
 * @returns response status with created duplicates (parsed body on success)
 */
export default async function (
  workspaceId: string,
  noteIds: NoteIdsToDuplicate | null,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    noteIds === null
      ? NOTES_ENDPOINTS.DUPLICATE_ALL(workspaceId)
      : NOTES_ENDPOINTS.DUPLICATE_MANY(workspaceId),
    {
      ...(noteIds === null
        ? {}
        : {
            body: JSON.stringify(noteIds),
          }),
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );

  const body: NotesDuplicateManyResponse | null = response.ok
    ? await response.json()
    : null;

  return {
    body,
    status: response.status,
    statusText: response.statusText,
  };
}
