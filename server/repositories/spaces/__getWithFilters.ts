import { and, asc, eq, getTableColumns } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbSpaceWithBaseSettings } from "~~/server/types/spaces/index.js";
import type { SpacesGetFilters } from "~~/shared/types/spaces/core.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { spaceBaseSettingsTable } from "~~/server/db/schemas/spaceBaseSettings.js";
import { spacesTable } from "~~/server/db/schemas/spaces.js";

import db from "~~/server/db/index.js";

/**
 * Get all spaces with provided userId
 *
 * @description
 * The base settings table is inner-joined: every space always has its
 * base settings row (created in the same transaction), so every space
 * of the list carries its `baseSettings` (`deleteRequiresPassword` and
 * `pinned`). The service `spaceId` column of the settings row is not selected
 * - it is not part of the API response
 *
 * @param userId - userId of spaces owner
 * @param filters - filter for finding spaces
 *
 * @returns array of spaces with their base settings
 */
export default async function (
  userId: DbSpaceWithBaseSettings["userId"],
  filters?: SpacesGetFilters,
): RepositoryResult<DbSpaceWithBaseSettings[]> {
  try {
    const spaces = await withDbRetry(() =>
      db
        .select({
          ...getTableColumns(spacesTable),
          baseSettings: {
            deleteRequiresPassword:
              spaceBaseSettingsTable.deleteRequiresPassword,
            pinned: spaceBaseSettingsTable.pinned,
          },
        })
        .from(spacesTable)
        .innerJoin(
          spaceBaseSettingsTable,
          eq(spaceBaseSettingsTable.spaceId, spacesTable.id),
        )
        .where(
          and(
            eq(spacesTable.userId, userId),
            filters?.type ? eq(spacesTable.type, filters.type) : undefined,
          ),
        )
        .orderBy(asc(spacesTable.createdAt), asc(spacesTable.id)),
    );

    return {
      data: spaces,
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
