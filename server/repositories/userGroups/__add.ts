import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { UserGroupId } from "~~/shared/types/userGroups.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { userGroupsTable } from "~~/server/db/schemas/userGroups.js";

import db from "~~/server/db/index.js";

/**
 * Ensure a membership exists while preserving all other memberships.
 *
 * @param userId - Existing account receiving membership
 * @param groupId - Existing group to join
 * @return Success for both a newly added and an already existing membership
 */
export default async function (
  userId: string,
  groupId: UserGroupId,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db
        .insert(userGroupsTable)
        .values({
          groupId,
          userId,
        })
        .onConflictDoNothing(),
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
        message: "Unable to assign user group",
      }),
    };
  }
}
