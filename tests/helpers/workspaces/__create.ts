import type { WorkspacesCreateResponse } from "~~/shared/apiResponses/workspaces/create.js";
import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces.js";

import ApiHelper from "../api/index.js";

/**
 * Create workspace with provided data
 *
 * @param workspace to create
 * @param Cookie auth cookies for authenticated request
 */
export default async function (
  workspace: WorkspaceDataToCreate,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.CREATE, {
    body: JSON.stringify([
      workspace,
    ]),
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
