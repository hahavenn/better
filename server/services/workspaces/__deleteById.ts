import type { Transaction } from "~~/server/types/transaction.js";
import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import BaseSettingsRepository from "~~/server/repositories/workspaces/baseSettings/index.js";
import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import __settingsRepositoryMap from "../../repositories/workspaces/settings/_.js";

/**
 * Delete workspace and all related data by workspaceId
 *
 * @description
 * Base workspace settings are always deleted within the same transaction as
 * the workspace. Type-specific workspace settings are deleted within the
 * same transaction as well. Workspace types without settings are deleted
 * without a settings callback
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
  const workspaceGetResult = await WorkspacesRepository.getById(workspaceId, [
    "type",
  ]);
  if (workspaceGetResult.error) {
    return {
      error: workspaceGetResult.error,
    };
  }

  const workspaceType = workspaceGetResult.data?.type;
  const settingsRepository = workspaceType
    ? __settingsRepositoryMap[workspaceType]
    : undefined;
  const runSettingsDeleteTransaction = settingsRepository
    ? (tx: Transaction) =>
        settingsRepository.runDeleteByWorkspaceIdTransaction(tx, workspaceId)
    : undefined;
  const runBaseSettingsDeleteTransaction = (tx: Transaction) =>
    BaseSettingsRepository.runDeleteByWorkspaceIdTransaction(tx, workspaceId);

  return await WorkspacesRepository.deleteById(
    workspaceId,
    runSettingsDeleteTransaction,
    runBaseSettingsDeleteTransaction,
  );
}
