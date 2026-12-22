import type { SpacesCreateResponse } from "~~/shared/apiResponses/spaces/create.js";
import type { SpaceDataToCreate } from "~~/shared/types/spaces/core.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "../api/index.js";

/**
 * Create spaces with provided data
 *
 * @param spaces array of spaces to create
 * @param Cookie auth cookies for authenticated request
 */
export default async function (spaces: SpaceDataToCreate[], Cookie: string) {
  const response = await ApiHelper.fetch(SPACES_ENDPOINTS.CREATE, {
    body: JSON.stringify(spaces),
    headers: {
      Cookie,
    },
    method: "POST",
  });
  if (!response.ok) {
    throw new Error(response.statusMessage ?? `HTTP ${response.status}`);
  }

  const body: SpacesCreateResponse = await response.json();

  return {
    data: body,
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
