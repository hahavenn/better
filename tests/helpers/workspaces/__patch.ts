import type { WorkspaceDataToUpdate } from "~~/shared/types/workspaces/core.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "../api/index.js";

/**
 * Update workspace with valid data
 *
 * @param workspaceId - id of the workspace to update
 * @param data - valid workspace data to update
 * @param Cookie auth cookies for authenticated request
 */
export default async function (
  workspaceId: string,
  data: WorkspaceDataToUpdate,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(
    WORKSPACES_ENDPOINTS.PATCH(workspaceId),
    {
      body: JSON.stringify(data),
      headers: {
        Cookie,
      },
      method: "PATCH",
    },
  );
  if (!response.ok) {
    throw new Error(response.statusText);
  }

  return {
    status: response.status,
    statusText: response.statusText,
  };
}
