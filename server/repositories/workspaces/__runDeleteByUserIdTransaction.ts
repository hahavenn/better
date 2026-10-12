import { eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbUser } from "~~/server/types/user.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import BaseSettingsRepository from "./baseSettings/index.js";
import __settingsRepositoryMap from "./settings/_.js";
import __deleteValuesTransactionMap from "./values/__deleteValuesTransactionMap.js";

/**
 * Delete every workspace and all workspace-owned data for a user
 *
 * @param tx - Existing account-deletion transaction
 * @param userId - Owner whose workspaces must be deleted
 * @return Successful deletion result or a repository error
 */
export default async function (
  tx: Transaction,
  userId: DbUser["id"],
): RepositoryResult<{
  success: true;
}> {
  try {
    const workspaces = await withDbRetry(() =>
      tx
        .select({
          id: workspacesTable.id,
          type: workspacesTable.type,
        })
        .from(workspacesTable)
        .where(eq(workspacesTable.userId, userId)),
    );

    for (const workspace of workspaces) {
      // biome-ignore lint/performance/noAwaitInLoops: workspace tables must be deleted in foreign-key order
      const valuesResult = await __deleteValuesTransactionMap[workspace.type](
        tx,
        workspace.id,
      );
      if (valuesResult.error) {
        throw valuesResult.error;
      }

      const settingsRepository = __settingsRepositoryMap[workspace.type];
      if (settingsRepository) {
        const settingsResult =
          await settingsRepository.runDeleteByWorkspaceIdTransaction(
            tx,
            workspace.id,
          );
        if (settingsResult.error) {
          throw settingsResult.error;
        }
      }

      const baseSettingsResult =
        await BaseSettingsRepository.runDeleteByWorkspaceIdTransaction(
          tx,
          workspace.id,
        );
      if (baseSettingsResult.error) {
        throw baseSettingsResult.error;
      }
    }

    await withDbRetry(() =>
      tx.delete(workspacesTable).where(eq(workspacesTable.userId, userId)),
    );

    return {
      data: {
        success: true,
      },
    };
  } catch (error) {
    if (CustomError.check(error)) {
      return {
        error,
      };
    }

    if (isSQLiteError(error)) {
      if (error.cause.code === "SQLITE_BUSY") {
        throw error;
      }

      logger(error.cause.code, {
        type: LOG_TYPES.SQLITE,
      });
      return {
        error: {
          code: CustomError.codes.FATAL,
          message: "Fatal",
        },
      };
    }

    logger(error);
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    };
  }
}
