import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "../api/index.js";

/**
 * Delete space
 *
 * @param spaceId - id of the space to delete
 * @param Cookie auth cookies for authenticated request
 */
export default async function (spaceId: string, Cookie: string) {
  const response = await ApiHelper.fetch(SPACES_ENDPOINTS.DELETE(spaceId), {
    headers: {
      Cookie,
    },
    method: "DELETE",
  });

  return {
    status: response.status,
    statusText: response.statusText,
  };
}
