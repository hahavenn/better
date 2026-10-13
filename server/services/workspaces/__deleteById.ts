import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";

/**
 * Delete workspace and all related data by workspaceId
 *
 * @description Owned workspace data is deleted by foreign-key cascades.
 */
export default async function (workspaceId: DbWorkspace["id"]): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: {
        success: true;
      };
      error?: never;
    }
> {
  return await WorkspacesRepository.deleteById(workspaceId);
}
