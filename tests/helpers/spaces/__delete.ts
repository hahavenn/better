import type { SpaceDataToDelete } from "~~/shared/types/spaces/core.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "../api/index.js";

/**
 * Delete space
 *
 * @param spaceId - id of the space to delete
 * @param Cookie auth cookies for authenticated request
 * @param data - Optional deletion credentials
 */
export default async function (
  spaceId: string,
  Cookie: string,
  data?: SpaceDataToDelete,
) {
  const response = await ApiHelper.fetch(SPACES_ENDPOINTS.DELETE(spaceId), {
    ...(data
      ? {
          body: JSON.stringify(data),
        }
      : {}),
    headers: {
      Cookie,
    },
    method: "DELETE",
  });

  return {
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
