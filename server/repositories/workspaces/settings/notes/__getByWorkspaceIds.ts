import { inArray } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNotesSettings } from "~~/server/types/workspaces/settings/notes.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { workspaceNotesSettingsTable } from "~~/server/db/schemas/workspaceNotesSettings.js";

import db from "~~/server/db/index.js";

/**
 * Get workspace notes settings by multiple `workspaceId`s
 *
 * @param workspaceIds - ids of workspaces to get settings for
 */
export default async function (
  workspaceIds: DbNotesSettings["workspaceId"][],
): RepositoryResult<DbNotesSettings[]> {
  try {
    if (workspaceIds.length === 0) {
      return {
        data: [],
      };
    }

    const settings = await withDbRetry(() =>
      db
        .select()
        .from(workspaceNotesSettingsTable)
        .where(inArray(workspaceNotesSettingsTable.workspaceId, workspaceIds)),
    );

    return {
      data: settings,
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
