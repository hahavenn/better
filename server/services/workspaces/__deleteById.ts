import type { DbWorkspace } from "~~/server/types/workspaces.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";

/**
 * Delete workspace and all related data by workspaceId
 */
export default async function (workspaceId: DbWorkspace["id"]) {
  return await WorkspacesRepository.deleteById(workspaceId);
}
