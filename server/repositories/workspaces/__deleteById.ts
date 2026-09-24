import { eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbWorkspace } from "~~/server/types/workspaces/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import db from "~~/server/db/index.js";

import __getById from "./__getById.js";
import __deleteValuesTransactionMap from "./values/__deleteValuesTransactionMap.js";

/**
 * Delete workspace by provided id and all related data
 *
 * @param workspaceId - id of workspace to delete
 * @param runSettingsDeleteTransaction - optional transaction to delete type-specific
 * workspace settings within the same transaction
 * @param runBaseSettingsDeleteTransaction - optional transaction to delete base
 * workspace settings within the same transaction
 */
export default async function (
  workspaceId: DbWorkspace["id"],
  runSettingsDeleteTransaction?: (tx: Transaction) => RepositoryResult<{
    success: true;
  }>,
  runBaseSettingsDeleteTransaction?: (tx: Transaction) => RepositoryResult<{
    success: true;
  }>,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        const getWorkspaceToDeleteResult = await __getById(workspaceId);
        if (getWorkspaceToDeleteResult.error) {
          throw getWorkspaceToDeleteResult.error;
        }
        const workspaceToDelete = getWorkspaceToDeleteResult.data;

        if (runBaseSettingsDeleteTransaction) {
          const baseSettingsDeleteTransactionResult =
            await runBaseSettingsDeleteTransaction(tx);
          if (baseSettingsDeleteTransactionResult.error) {
            throw baseSettingsDeleteTransactionResult.error;
          }
        }

        if (runSettingsDeleteTransaction) {
          const settingsDeleteTransactionResult =
            await runSettingsDeleteTransaction(tx);
          if (settingsDeleteTransactionResult.error) {
            throw settingsDeleteTransactionResult.error;
          }
        }

        const valuesDeleteTransactionResult =
          await __deleteValuesTransactionMap[workspaceToDelete.type](
            tx,
            workspaceToDelete.id,
          );
        if (valuesDeleteTransactionResult.error) {
          throw valuesDeleteTransactionResult.error;
        }

        await tx
          .delete(workspacesTable)
          .where(eq(workspacesTable.id, workspaceId));
      }),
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
      switch (error.cause.code) {
        case "SQLITE_BUSY": {
          return {
            error: {
              code: CustomError.codes.RETRY,
              message: "Try again later",
            },
          };
        }
        default: {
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
      }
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
