import { and, eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbWorkspace } from "~~/server/types/workspaces.js";
import type {
  WorkspaceBase,
  WorkspacesGetFilters,
} from "~~/shared/types/workspaces.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import db from "~~/server/db/index.js";

/**
 * Get all workspaces with provided userId
 *
 * @param userId - userId of workspaces owner
 * @param filters - filter for finding workspaces
 *
 * @returns array of workspaces
 */
export default async function (
  userId: DbWorkspace["userId"],
  filters?: WorkspacesGetFilters,
): RepositoryResult<WorkspaceBase[]> {
  try {
    const workspaces = await withDbRetry(() =>
      db
        .select()
        .from(workspacesTable)
        .where(
          and(
            eq(workspacesTable.userId, userId),
            filters?.type ? eq(workspacesTable.type, filters.type) : undefined,
          ),
        ),
    );

    return {
      data: workspaces,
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
