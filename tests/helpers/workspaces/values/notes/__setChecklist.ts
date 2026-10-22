import type { NoteDataToSetChecklistMany } from "~~/shared/types/workspaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Set checklist mode for selected notes or every note.
 *
 * @param workspaceId - Workspace containing the notes
 * @param updates - Selected updates, or `null` for explicit all-mode
 * @param Cookie - Authentication cookie
 * @param allEnabled - All-mode target, required when updates is `null`
 */
export default async function (
  workspaceId: string,
  updates: NoteDataToSetChecklistMany | null,
  Cookie: string,
  allEnabled = false,
) {
  const response = await ApiHelper.fetch(
    updates === null
      ? NOTES_ENDPOINTS.SET_CHECKLIST_ALL(workspaceId, allEnabled)
      : NOTES_ENDPOINTS.SET_CHECKLIST_MANY(workspaceId),
    {
      ...(updates === null
        ? {}
        : {
            body: JSON.stringify(updates),
          }),
      headers: {
        Cookie,
      },
      method: "PATCH",
    },
  );

  return {
    status: response.status,
    statusText: response.statusText,
  };
}
