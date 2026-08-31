import { createError } from "#imports";

import type { DbUser } from "../types/user.js";
import type { DbWorkspace } from "../types/workspaces.js";

import WorkspacesService from "../services/workspaces/index.js";

/**
 * Ensure user own workspace. Otherwise throw 404
 */
export default async function (
  userId: DbUser["id"],
  workspaceId: DbWorkspace["id"],
) {
  const workspaceUserId = (
    await WorkspacesService.getById(workspaceId, [
      "userId",
    ])
  ).data?.userId;
  if (userId !== workspaceUserId) {
    throw createError({
      status: 404,
      statusText: "Workspace not found",
    });
  }
}
