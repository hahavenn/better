import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbUserProfile } from "~~/server/types/userProfile.js";
import type { UserAvatar, UserProfileUpdate } from "~~/shared/types/profile.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import withDbRetry from "~~/server/utils/db/withDbRetry.js";
import storageError from "~~/server/utils/errors/storageError.js";
import logger from "~~/server/utils/logger/logger.js";
import isPostgreSQLError from "~~/server/utils/typeGuards/isPostgreSQLError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { userProfilesTable } from "~~/server/db/schemas/userProfiles.js";

import db from "~~/server/db/index.js";

/**
 * Atomically save all editable profile fields in one upsert.
 *
 * @param userId - Authenticated owner
 * @param data - Validated complete editable fields.
 * @param avatar - New metadata, null to remove, undefined to preserve atomically.
 * @return Persisted row or a safe error
 */
export default async function (
  userId: string,
  data: Omit<UserProfileUpdate, "avatarAction">,
  avatar?: UserAvatar | null,
): RepositoryResult<DbUserProfile> {
  try {
    const now = new Date().toISOString();
    const rows = await withDbRetry(() =>
      db
        .insert(userProfilesTable)
        .values({
          ...data,
          avatar: avatar ?? null,
          userId,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: userProfilesTable.userId,
          set: {
            ...data,
            ...(avatar === undefined
              ? {}
              : {
                  avatar,
                }),
            updatedAt: now,
          },
        })
        .returning(),
    );
    const row = rows[0];
    if (!row) {
      throw new Error("Profile update returned no row");
    }
    return {
      data: row,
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
