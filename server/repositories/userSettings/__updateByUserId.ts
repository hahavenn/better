import { eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbUserSettings } from "~~/server/types/userSettings.js";
import type { UserSettingsUpdate } from "~~/shared/types/users.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { userSettingsTable } from "~~/server/db/schemas/userSettings.js";

import db from "~~/server/db/index.js";

/**
 * Update and return user settings
 *
 * @param userId - Settings owner
 * @param toUpdate - Validated settings fields
 * @return Updated settings or a repository error
 */
export default async function (
  userId: DbUserSettings["userId"],
  toUpdate: UserSettingsUpdate,
): RepositoryResult<DbUserSettings> {
  try {
    const settings = await withDbRetry(() =>
      db
        .update(userSettingsTable)
        .set(toUpdate)
        .where(eq(userSettingsTable.userId, userId))
        .returning()
        .then((rows) => rows[0]),
    );

    if (!settings) {
      throw CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "User settings not found",
      });
    }

    return {
      data: settings,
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
      return {
        error: {
          code: CustomError.codes.FATAL,
          message: "Fatal",
        },
      };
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
