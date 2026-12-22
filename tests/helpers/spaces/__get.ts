import type { SpacesGetResponse } from "~~/shared/apiResponses/spaces/get.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "../api/index.js";

/**
 * Get user's spaces
 *
 * @returns list of user's spaces
 */
export default async function (Cookie: string) {
  const response = await ApiHelper.fetch(SPACES_ENDPOINTS.GET, {
    headers: {
      Cookie,
    },
    method: "GET",
  });
  if (!response.ok) {
    throw new Error(response.statusMessage ?? `HTTP ${response.status}`);
  }

  const body: SpacesGetResponse = await response.json();

  return {
    status: response.status,
    statusMessage: response.statusMessage,
    type: response.type,
    spaces: body,
  };
}
