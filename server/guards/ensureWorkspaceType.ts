import { createError } from "#imports";

import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { WorkspaceType } from "~~/shared/types/workspaces/core.js";

import WorkspacesService from "~~/server/services/workspaces/index.js";

/**
 * Ensure workspace has the expected type. Otherwise throw 404.
 *
 * @param workspaceId - Workspace id to check
 * @param type - Expected workspace type
 */
export default async function (
  workspaceId: DbWorkspace["id"],
  type: WorkspaceType,
) {
  const workspaceType = (
    await WorkspacesService.getById(workspaceId, [
      "type",
    ])
  ).data?.type;

  if (workspaceType !== type) {
    throw createError({
      status: 404,
      statusText: "Workspace not found",
    });
  }
}
