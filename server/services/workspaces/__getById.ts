import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.ts";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";

export default async function (
  workspaceId: DbWorkspace["id"],
  toReturn?: Parameters<typeof WorkspacesRepository.getById>[1],
): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: Partial<DbWorkspace> | undefined;
      error?: never;
    }
> {
  return await (toReturn
    ? WorkspacesRepository.getById(workspaceId, toReturn)
    : WorkspacesRepository.getById(workspaceId));
}
