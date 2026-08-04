import type { WorkspacesGetFullResponse } from "~~/shared/apiResponses/workspaces/getFull.js";
import type { WorkspaceBase } from "~~/shared/types/workspaces.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces.js";

import customFetch from "../api/customFetch.js";

/**
 * Get full info about workspace
 *
 * @param workspaceId - id of workspace to get
 *
 * @returns full workspace data with values
 */
export default async function (
  Cookie: string,
  workspaceId: WorkspaceBase["id"],
) {
  const response = await customFetch(
    WORKSPACES_ENDPOINTS.GET_FULL(workspaceId),
    {
      headers: {
        Cookie,
      },
      method: "GET",
    },
  );
  if (!response.ok) {
    throw new Error(response.statusText);
  }

  const body: WorkspacesGetFullResponse = await response.json();

  return {
    status: response.status,
    statusText: response.statusText,
    type: response.type,
    workspace: body,
  };
}
