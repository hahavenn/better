import type { NotesCopyManyResponse } from "~~/shared/apiResponses/workspaces/values/notes/copyMany.js";
import type { NoteDataToCopyMany } from "~~/shared/types/workspaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Copy selected notes or every note to another workspace.
 *
 * @param workspaceId - Source workspace id
 * @param toCopy - Selected-copy data, or target-only data for copy-all
 * @param Cookie - Auth cookies for the request
 * @return Response status with created copies on success
 */
export default async function (
  workspaceId: string,
  toCopy:
    | NoteDataToCopyMany
    | {
        noteIds: null;
        targetWorkspaceId: string;
      },
  Cookie: string,
) {
  const isCopyAll = toCopy.noteIds === null;
  const response = await ApiHelper.fetch(
    isCopyAll
      ? NOTES_ENDPOINTS.COPY_ALL(workspaceId)
      : NOTES_ENDPOINTS.COPY_MANY(workspaceId),
    {
      body: JSON.stringify(
        isCopyAll
          ? {
              targetWorkspaceId: toCopy.targetWorkspaceId,
            }
          : toCopy,
      ),
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );

  const body: NotesCopyManyResponse | null = response.ok
    ? await response.json()
    : null;

  return {
    body,
    status: response.status,
    statusText: response.statusText,
  };
}
