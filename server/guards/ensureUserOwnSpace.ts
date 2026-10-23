import { createError } from "#imports";

import type { DbSpace } from "~~/server/types/spaces";
import type { DbUser } from "~~/server/types/user.js";

import SpacesService from "~~/server/services/spaces/index.js";

/**
 * Ensure user own space. Otherwise throw 404
 */
export default async function (userId: DbUser["id"], spaceId: DbSpace["id"]) {
  const spaceUserId = (
    await SpacesService.getById(spaceId, [
      "userId",
    ])
  ).data?.userId;
  if (userId !== spaceUserId) {
    throw createError({
      status: 404,
      statusText: "Space not found",
    });
  }
}
