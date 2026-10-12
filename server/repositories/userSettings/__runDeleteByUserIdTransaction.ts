import { eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbUserSettings } from "~~/server/types/userSettings.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { userSettingsTable } from "~~/server/db/schemas/userSettings.js";

/**
 * Delete user settings inside the account-deletion transaction
 *
 * @param tx - Existing account-deletion transaction
 * @param userId - Settings owner
 * @return Successful deletion result or a repository error
 */
export default async function (
  tx: Transaction,
  userId: DbUserSettings["userId"],
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      tx.delete(userSettingsTable).where(eq(userSettingsTable.userId, userId)),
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
