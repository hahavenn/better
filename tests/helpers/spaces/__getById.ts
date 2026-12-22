import type { SpacesGetFullResponse } from "~~/shared/apiResponses/spaces/getFull.js";
import type { SpaceBase } from "~~/shared/types/spaces/core.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "../api/index.js";

/**
 * Get full info about space
 *
 * @param spaceId - id of space to get
 *
 * @returns full space data with values
 */
export default async function (Cookie: string, spaceId: SpaceBase["id"]) {
  const response = await ApiHelper.fetch(SPACES_ENDPOINTS.GET_FULL(spaceId), {
    headers: {
      Cookie,
    },
    method: "GET",
  });
  if (!response.ok) {
    throw new Error(response.statusMessage ?? `HTTP ${response.status}`);
  }

  const body: SpacesGetFullResponse = await response.json();

  return {
    status: response.status,
    statusMessage: response.statusMessage,
    type: response.type,
    space: body,
  };
}
