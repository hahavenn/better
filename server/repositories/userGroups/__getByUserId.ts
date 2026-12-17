import { asc, eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { UserGroupIds } from "~~/shared/types/userGroups.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { userGroupsTable } from "~~/server/db/schemas/userGroups.js";

import db from "~~/server/db/index.js";

/**
 * Read the current memberships without caching authorization data.
 *
 * @param userId - Account whose memberships are requested
 * @return Sorted group UUIDs, including an empty array for no memberships
 */
export default async function (userId: string): RepositoryResult<UserGroupIds> {
  try {
    const rows = await withDbRetry(() =>
      db
        .select({
          groupId: userGroupsTable.groupId,
        })
        .from(userGroupsTable)
        .where(eq(userGroupsTable.userId, userId))
        .orderBy(asc(userGroupsTable.groupId)),
    );
    return {
      data: rows.map((row) => row.groupId),
    };
  } catch (error) {
    const capacityError = storageError(error);
    if (capacityError) {
      return {
        error: capacityError,
      };
    }
    if (isPostgreSQLError(error)) {
      if (
        [
          "40001",
          "40P01",
        ].includes(error.cause.code)
      ) {
        return {
          error: CustomError.create({
            code: CustomError.codes.RETRY,
            message: "Try again later",
          }),
        };
      }
      logger(error.cause.code, {
        type: LOG_TYPES.DATABASE,
      });
    } else {
      logger(error);
    }
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Unable to read user groups",
      }),
    };
  }
}
