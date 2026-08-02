import type { DbWorkspace } from "~~/server/types/workspaces.js";
import type { WorkspacesGetFilters } from "~~/shared/types/workspaces.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";

/**
 * Get workspaces of related user
 *
 * @param userId id of user those workspaces are should be returned
 * @param filters filters for returning workspaces
 */
export default async function (
  userId: DbWorkspace["userId"],
  filters?: WorkspacesGetFilters,
) {
  return await WorkspacesRepository.getWithFilters(userId, filters);
}
