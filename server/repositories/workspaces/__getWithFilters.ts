import { and, asc, eq, getTableColumns } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbWorkspaceWithBaseSettings } from "~~/server/types/workspaces/index.js";
import type { WorkspacesGetFilters } from "~~/shared/types/workspaces/core.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { workspaceBaseSettingsTable } from "~~/server/db/schemas/workspaceBaseSettings.js";
import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import db from "~~/server/db/index.js";

/**
 * Get all workspaces with provided userId
 *
 * @description
 * The base settings table is inner-joined: every workspace always has its
 * base settings row (created in the same transaction), so every workspace
 * of the list carries its `baseSettings` (e.g. `pinned` for the list
 * ordering). The service `workspaceId` column of the settings row is not
 * selected - it is not part of the API response
 *
 * @param userId - userId of workspaces owner
 * @param filters - filter for finding workspaces
 *
 * @returns array of workspaces with their base settings
 */
export default async function (
  userId: DbWorkspaceWithBaseSettings["userId"],
  filters?: WorkspacesGetFilters,
): RepositoryResult<DbWorkspaceWithBaseSettings[]> {
  try {
    const workspaces = await withDbRetry(() =>
      db
        .select({
          ...getTableColumns(workspacesTable),
          baseSettings: {
            pinned: workspaceBaseSettingsTable.pinned,
          },
        })
        .from(workspacesTable)
        .innerJoin(
          workspaceBaseSettingsTable,
          eq(workspaceBaseSettingsTable.workspaceId, workspacesTable.id),
        )
        .where(
          and(
            eq(workspacesTable.userId, userId),
            filters?.type ? eq(workspacesTable.type, filters.type) : undefined,
          ),
        )
        .orderBy(asc(workspacesTable.createdAt), asc(workspacesTable.id)),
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
