import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbUserSettings } from "~~/server/types/userSettings.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { userSettingsTable } from "~~/server/db/schemas/userSettings.js";

/**
 * Create user settings inside an existing transaction
 *
 * @param tx - Existing user-creation transaction
 * @param toCreate - Complete settings row
 * @return Successful creation result or a repository error
 */
export default async function (
  tx: Transaction,
  toCreate: DbUserSettings,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() => tx.insert(userSettingsTable).values(toCreate));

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
      if (
        [
          "40001",
          "40P01",
        ].includes(error.cause.code)
      ) {
        throw error;
      }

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

    logger(error);
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    };
  }
}
