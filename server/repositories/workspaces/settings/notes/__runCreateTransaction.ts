import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbNotesSettings } from "~~/server/types/workspaces/settings/notes.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { workspaceNotesSettingsTable } from "~~/server/db/schemas/workspaceNotesSettings.js";

/**
 * Run transaction of creating workspace notes settings
 */
export default async function (
  tx: Transaction,
  toCreate: DbNotesSettings,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      tx.insert(workspaceNotesSettingsTable).values(toCreate),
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
