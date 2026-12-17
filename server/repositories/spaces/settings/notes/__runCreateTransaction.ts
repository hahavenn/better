import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNotesSettings } from "~~/server/types/spaces/settings/notes.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { spaceNotesSettingsTable } from "~~/server/db/schemas/spaceNotesSettings.js";

/**
 * Run transaction of creating space notes settings
 */
export default async function (
  tx: Transaction,
  toCreate: DbNotesSettings,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      tx.insert(spaceNotesSettingsTable).values(toCreate),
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
          throw error;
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
