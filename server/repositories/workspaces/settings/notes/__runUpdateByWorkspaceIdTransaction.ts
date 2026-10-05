import { eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbNotesSettings } from "~~/server/types/workspaces/settings/notes.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { workspaceNotesSettingsTable } from "~~/server/db/schemas/workspaceNotesSettings.js";

/**
 * Run transaction of updating workspace notes settings by `workspaceId`
 */
export default async function (
  tx: Transaction,
  workspaceId: DbNotesSettings["workspaceId"],
  toUpdate: {
    [K in keyof Omit<DbNotesSettings, "workspaceId">]?:
      | DbNotesSettings[K]
      | undefined;
  },
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      tx
        .update(workspaceNotesSettingsTable)
        .set(toUpdate)
        .where(eq(workspaceNotesSettingsTable.workspaceId, workspaceId)),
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
          throw error;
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
