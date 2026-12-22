import type { SpacesDuplicateResponse } from "~~/shared/apiResponses/spaces/duplicate.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Duplicate space
 *
 * @param spaceId - id of the space to duplicate
 * @param Cookie auth cookies for authenticated request
 *
 * @returns response status with the created duplicate (parsed body on success)
 */
export default async function (spaceId: string, Cookie: string) {
  const response = await ApiHelper.fetch(SPACES_ENDPOINTS.DUPLICATE(spaceId), {
    headers: {
      Cookie,
    },
    method: "POST",
  });

  const body: SpacesDuplicateResponse | null = response.ok
    ? await response.json()
    : null;

  return {
    body,
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
