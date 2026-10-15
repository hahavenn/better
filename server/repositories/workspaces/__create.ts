import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbWorkspace } from "~~/server/types/workspaces/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import db from "~~/server/db/index.js";

/**
 * Create workspace
 *
 * @param toCreate - workspace to create
 * @param runSettingsCreateTransaction - optional transaction to create type-specific
 * workspace settings within the same transaction
 * @param runBaseSettingsCreateTransaction - optional transaction to create
 * base workspace settings within the same transaction
 * @param runValuesCreateTransaction - optional transaction to create the
 * workspace type's values within the same transaction
 */
export default async function (
  toCreate: DbWorkspace,
  runSettingsCreateTransaction?: (tx: Transaction) => RepositoryResult<{
    success: true;
  }>,
  runBaseSettingsCreateTransaction?: (tx: Transaction) => RepositoryResult<{
    success: true;
  }>,
  runValuesCreateTransaction?: (tx: Transaction) => RepositoryResult<{
    success: true;
  }>,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        await tx.insert(workspacesTable).values(toCreate);

        if (runBaseSettingsCreateTransaction) {
          const createBaseSettingsResult =
            await runBaseSettingsCreateTransaction(tx);
          if (createBaseSettingsResult.error) {
            throw createBaseSettingsResult.error;
          }
        }

        if (runSettingsCreateTransaction) {
          const createSettingsResult = await runSettingsCreateTransaction(tx);
          if (createSettingsResult.error) {
            throw createSettingsResult.error;
          }
        }

        if (runValuesCreateTransaction) {
          const createValuesResult = await runValuesCreateTransaction(tx);
          if (createValuesResult.error) {
            throw createValuesResult.error;
          }
        }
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
