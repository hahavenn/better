import { inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbWorkspaceBaseSettings } from "~~/server/types/workspaces/baseSettings.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { workspaceBaseSettingsTable } from "~~/server/db/schemas/workspaceBaseSettings.js";

import db from "~~/server/db/index.js";

/**
 * Get workspace base settings by multiple `workspaceId`s
 *
 * @param workspaceIds - ids of workspaces to get settings for
 */
export default async function (
  workspaceIds: DbWorkspaceBaseSettings["workspaceId"][],
): RepositoryResult<DbWorkspaceBaseSettings[]> {
  try {
    if (workspaceIds.length === 0) {
      return {
        data: [],
      };
    }

    const settings = await withDbRetry(() =>
      db
        .select()
        .from(workspaceBaseSettingsTable)
        .where(inArray(workspaceBaseSettingsTable.workspaceId, workspaceIds)),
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
