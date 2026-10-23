import { createError } from "#imports";

import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { SpaceType } from "~~/shared/types/spaces/core.js";

import SpacesService from "~~/server/services/spaces/index.js";

/**
 * Ensure space has the expected type. Otherwise throw 404.
 *
 * @param spaceId - Space id to check
 * @param type - Expected space type
 */
export default async function (spaceId: DbSpace["id"], type: SpaceType) {
  const spaceType = (
    await SpacesService.getById(spaceId, [
      "type",
    ])
  ).data?.type;

  if (spaceType !== type) {
    throw createError({
      status: 404,
      statusText: "Space not found",
    });
  }
}
