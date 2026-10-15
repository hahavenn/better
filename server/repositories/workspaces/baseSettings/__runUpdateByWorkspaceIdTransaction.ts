import { eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbWorkspaceBaseSettings } from "~~/server/types/workspaces/baseSettings.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { workspaceBaseSettingsTable } from "~~/server/db/schemas/workspaceBaseSettings.js";

/**
 * Run transaction of updating workspace base settings by `workspaceId`
 */
export default async function (
  tx: Transaction,
  workspaceId: DbWorkspaceBaseSettings["workspaceId"],
  toUpdate: {
    [K in keyof Omit<DbWorkspaceBaseSettings, "workspaceId">]?:
      | DbWorkspaceBaseSettings[K]
      | undefined;
  },
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      tx
        .update(workspaceBaseSettingsTable)
        .set(toUpdate)
        .where(eq(workspaceBaseSettingsTable.workspaceId, workspaceId)),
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
