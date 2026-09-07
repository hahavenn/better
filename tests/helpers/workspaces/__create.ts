import type { WorkspacesCreateResponse } from "~~/shared/apiResponses/workspaces/create.js";
import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces/core.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "../api/index.js";

/**
 * Create workspaces with provided data
 *
 * @param workspaces array of workspaces to create
 * @param Cookie auth cookies for authenticated request
 */
export default async function (
  workspaces: WorkspaceDataToCreate[],
  Cookie: string,
) {
  const response = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
    body: JSON.stringify(workspaces),
    headers: {
      Cookie,
    },
    method: "POST",
  });
  if (!response.ok) {
    throw new Error(response.statusText);
  }

  const body: WorkspacesCreateResponse = await response.json();

  return {
    data: body,
    status: response.status,
    statusText: response.statusText,
  };
}
