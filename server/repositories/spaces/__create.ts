import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { spacesTable } from "~~/server/db/schemas/spaces.js";

import db from "~~/server/db/index.js";

/**
 * Create space
 *
 * @param toCreate - space to create
 * @param runSettingsCreateTransaction - optional transaction to create type-specific
 * space settings within the same transaction
 * @param runBaseSettingsCreateTransaction - optional transaction to create
 * base space settings within the same transaction
 * @param runValuesCreateTransaction - optional transaction to create the
 * space type's values within the same transaction
 */
export default async function (
  toCreate: DbSpace,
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
        await tx.insert(spacesTable).values(toCreate);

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
    const capacityError = storageError(error);
    if (capacityError) {
      return {
        error: capacityError,
      };
    }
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

    logger("Space creation failed");
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    };
  }
}
