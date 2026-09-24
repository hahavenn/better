import type { DbWorkspaceWithBaseSettings } from "~~/server/types/workspaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { WorkspacesGetFilters } from "~~/shared/types/workspaces/core.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";

/**
 * Get workspaces of related user
 *
 * @description
 * The list carries the base settings of every workspace (joined by the
 * repository); type-specific settings are not part of the list response -
 * they come only with the full workspace, so the repository result is
 * returned as is
 *
 * @param userId - id of user those workspaces are should be returned
 * @param filters - filters for returning workspaces
 */
export default async function (
  userId: DbWorkspaceWithBaseSettings["userId"],
  filters?: WorkspacesGetFilters,
): Promise<
  | {
      error: CustomErrorType;
      data?: never;
    }
  | {
      data: DbWorkspaceWithBaseSettings[];
      error?: never;
    }
> {
  const workspacesResult = await WorkspacesRepository.getWithFilters(
    userId,
    filters,
  );
  if (workspacesResult.error) {
    return {
      error: workspacesResult.error,
    };
  }

  return {
    data: workspacesResult.data,
  };
}
