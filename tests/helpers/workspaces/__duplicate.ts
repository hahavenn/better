import type { WorkspacesDuplicateResponse } from "~~/shared/apiResponses/workspaces/duplicate.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Duplicate workspace
 *
 * @param workspaceId - id of the workspace to duplicate
 * @param Cookie auth cookies for authenticated request
 *
 * @returns response status with the created duplicate (parsed body on success)
 */
export default async function (workspaceId: string, Cookie: string) {
  const response = await ApiHelper.fetch(
    WORKSPACES_ENDPOINTS.DUPLICATE(workspaceId),
    {
      headers: {
        Cookie,
      },
      method: "POST",
    },
  );

  const body: WorkspacesDuplicateResponse | null = response.ok
    ? await response.json()
    : null;

  return {
    body,
    status: response.status,
    statusText: response.statusText,
  };
}
