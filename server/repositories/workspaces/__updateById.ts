import { eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { WorkspaceDataToUpdate } from "~~/shared/types/workspaces/core.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import db from "~~/server/db/index.js";

/**
 * Update workspace by given id
 *
 * @description
 * If `updatedAt` doesn't provided - manually set it to current time
 *
 * @param id - id of workspace to update
 * @param toUpdate - workspace data to update
 * @param runSettingsUpdateTransaction - optional callback to update type-specific
 * workspace settings within the same transaction
 * @param runBaseSettingsUpdateTransaction - optional callback to update base
 * workspace settings within the same transaction
 */
export default async function (
  id: DbWorkspace["id"],
  toUpdate: WorkspaceDataToUpdate,
  runSettingsUpdateTransaction?: (tx: Transaction) => RepositoryResult<{
    success: true;
  }>,
  runBaseSettingsUpdateTransaction?: (tx: Transaction) => RepositoryResult<{
    success: true;
  }>,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        await tx
          .update(workspacesTable)
          .set(toUpdate)
          .where(eq(workspacesTable.id, id));

        if (runBaseSettingsUpdateTransaction) {
          const baseSettingsUpdateResult =
            await runBaseSettingsUpdateTransaction(tx);
          if (baseSettingsUpdateResult.error) {
            throw baseSettingsUpdateResult.error;
          }
        }

        if (runSettingsUpdateTransaction) {
          const settingsUpdateResult = await runSettingsUpdateTransaction(tx);
          if (settingsUpdateResult.error) {
            throw settingsUpdateResult.error;
          }
        }
      }),
    );

    return {
      data: {
        success: true,
      },
    };
  } catch (error: unknown) {
    if (CustomError.check(error)) {
      return {
        error,
      };
    }

    if (isPostgreSQLError(error)) {
      switch (error.cause.code) {
        case "40001":
        case "40P01": {
          return {
            error: {
              code: CustomError.codes.RETRY,
              message: "Try again later",
            },
          };
        }
        default: {
          logger(error.cause.code, {
            type: LOG_TYPES.DATABASE,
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
