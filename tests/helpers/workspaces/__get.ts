import type { WorkspacesGetResponse } from "~~/shared/apiResponses/workspaces/get.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import ApiHelper from "../api/index.js";

/**
 * Get user's workspaces
 *
 * @returns list of user's workspaces
 */
export default async function (Cookie: string) {
  const response = await ApiHelper.fetch(WORKSPACES_ENDPOINTS.GET, {
    headers: {
      Cookie,
    },
    method: "GET",
  });
  if (!response.ok) {
    throw new Error(response.statusText);
  }

  const body: WorkspacesGetResponse = await response.json();

  return {
    status: response.status,
    statusText: response.statusText,
    type: response.type,
    workspaces: body,
  };
}
