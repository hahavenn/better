import { eq } from "drizzle-orm";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { UserAvatar } from "~~/shared/types/profile.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import withDbRetry from "~~/server/utils/db/withDbRetry.js";
import storageError from "~~/server/utils/errors/storageError.js";
import logger from "~~/server/utils/logger/logger.js";
import isPostgreSQLError from "~~/server/utils/typeGuards/isPostgreSQLError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { userProfilesTable } from "~~/server/db/schemas/userProfiles.js";

import db from "~~/server/db/index.js";

/**
 * Read the owner's current avatar without loading personal profile fields.
 *
 * @param userId - Authenticated owner
 * @return Metadata, null before a photo is saved, or a safe error
 */
export default async function (
  userId: string,
): RepositoryResult<UserAvatar | null> {
  try {
    const rows = await withDbRetry(() =>
      db
        .select({
          avatar: userProfilesTable.avatar,
        })
        .from(userProfilesTable)
        .where(eq(userProfilesTable.userId, userId)),
    );
    return {
      data: rows[0]?.avatar ?? null,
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
          error: {
            code: CustomError.codes.RETRY,
            message: "Try again later",
          },
        };
      }
      logger(error.cause.code, {
        type: LOG_TYPES.DATABASE,
      });
    } else {
      logger("Profile persistence failed", {
        type: LOG_TYPES.DATABASE,
      });
    }
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Unable to access profile",
      },
    };
  }
}
