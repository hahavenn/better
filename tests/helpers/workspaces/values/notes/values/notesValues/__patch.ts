import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/values/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Update note value
 *
 * Unlike `WorkspacesHelper.patch`, does not throw on non-2xx responses —
 * error cases are asserted through the returned status. `data` is not typed:
 * the helper is also used for invalid-payload error cases
 *
 * @param workspaceId - id of the workspace containing the note
 * @param noteId - id of the note containing the note value
 * @param noteValueId - id of the note value to update
 * @param Cookie auth cookies for authenticated request
 * @param data - note value data to update
 */
export default async function (
  workspaceId: string,
  noteId: string,
  noteValueId: string,
  Cookie: string,
  data: unknown,
) {
  const response = await ApiHelper.fetch(
    NOTES_VALUES_ENDPOINTS.PATCH(workspaceId, noteId, noteValueId),
    {
      body: JSON.stringify(data),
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
