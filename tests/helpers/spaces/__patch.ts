import type { SpaceDataToUpdate } from "~~/shared/types/spaces/core.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "../api/index.js";

/**
 * Update space with valid data
 *
 * @param spaceId - id of the space to update
 * @param data - valid space data to update
 * @param Cookie auth cookies for authenticated request
 */
export default async function (
  spaceId: string,
  data: SpaceDataToUpdate,
  Cookie: string,
) {
  const response = await ApiHelper.fetch(SPACES_ENDPOINTS.PATCH(spaceId), {
    body: JSON.stringify(data),
    headers: {
      Cookie,
    },
    method: "PATCH",
  });
  if (!response.ok) {
    throw new Error(response.statusMessage ?? `HTTP ${response.status}`);
  }

  return {
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
