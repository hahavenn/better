import type { DbWorkspace } from "~~/server/types/workspaces.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { WorkspaceFull } from "~~/shared/types/workspaces.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces.js";

import NotesRepository from "~~/server/repositories/notes/index.js";
import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";

/**
 * Get full info about workspace by `workspaceId`
 */
export default async function (workspaceId: DbWorkspace["id"]): Promise<
  | {
      error: CustomErrorType;
      data?: never;
    }
  | {
      data: WorkspaceFull;
      error?: never;
    }
> {
  const workspaceGetResult = await WorkspacesRepository.getById(workspaceId);
  if (workspaceGetResult.error) {
    return {
      error: workspaceGetResult.error,
    };
  }

  const values = await {
    [WORKSPACE_TYPES.NOTES]: NotesRepository.getByWorkspaceId,
  }[workspaceGetResult.data.type](workspaceGetResult.data.id);
  if (values.error) {
    return {
      error: values.error,
    };
  }

  return {
    data: {
      ...workspaceGetResult.data,
      values: values.data ?? [],
    },
  };
}
