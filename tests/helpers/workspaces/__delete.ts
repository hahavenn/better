import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "../api/index.js";

/**
 * Delete workspace
 *
 * @param workspaceId - id of the workspace to delete
 * @param Cookie auth cookies for authenticated request
 */
export default async function (workspaceId: string, Cookie: string) {
  const response = await ApiHelper.fetch(
    WORKSPACES_ENDPOINTS.DELETE(workspaceId),
    {
      headers: {
        Cookie,
      },
      method: "DELETE",
    },
  );

  return {
    status: response.status,
    statusText: response.statusText,
  };
}
