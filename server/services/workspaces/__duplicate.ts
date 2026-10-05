import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type {
  WorkspaceDataToCreate,
  WorkspaceFull,
} from "~~/shared/types/workspaces/core.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import __create from "./__create.js";
import __workspaceDuplicateAdapterMap from "./__duplicate/_.js";
import __getFullById from "./__getFullById.js";

/**
 * Duplicate workspace by id
 *
 * @description
 * The copy fully repeats the original (`name`, `description`, `type` and
 * its per-type content — type-specific `settings` and workspace values),
 * but gets a fresh `id` and fresh server-generated timestamps. The copy is
 * never pinned to the top of the workspaces list — its `pinned` base
 * setting is always `false`. The per-type part of the create data is built
 * by the workspace type's duplicate adapter (see `./__duplicate/_.js`) — a
 * workspace type without a registered adapter has no duplicate support and
 * duplicating it fails with a fatal error
 *
 * @param workspaceId - id of workspace to duplicate
 *
 * @return created duplicate (full workspace object) or service error
 */
export default async function (workspaceId: DbWorkspace["id"]): Promise<
  | {
      data: WorkspaceFull;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const originalResult = await __getFullById(workspaceId);
  if (originalResult.error) {
    return {
      error: originalResult.error,
    };
  }

  const original = originalResult.data;

  const duplicateAdapter = __workspaceDuplicateAdapterMap[original.type];
  if (!duplicateAdapter) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  const toCreate: WorkspaceDataToCreate[] = [
    {
      ...duplicateAdapter(original),
      baseSettings: {
        pinned: false,
      },
      createdAt: null,
      description: original.description,
      id: null,
      name: original.name,
      updatedAt: null,
      userId: original.userId,
    },
  ];

  const createResult = await __create(toCreate);
  const created = createResult.success[0];
  if (!created) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: createResult.failed[0]?.reason ?? "Fatal",
      }),
    };
  }

  const createdFullResult = await __getFullById(created.id);
  if (createdFullResult.error) {
    return {
      error: createdFullResult.error,
    };
  }

  return {
    data: createdFullResult.data,
  };
}
