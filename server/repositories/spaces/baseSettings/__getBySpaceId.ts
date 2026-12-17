import { eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbSpaceBaseSettings } from "~~/server/types/spaces/baseSettings.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { spaceBaseSettingsTable } from "~~/server/db/schemas/spaceBaseSettings.js";

import db from "~~/server/db/index.js";

/**
 * Get space base settings by `spaceId`
 */
export default async function (
  spaceId: DbSpaceBaseSettings["spaceId"],
): RepositoryResult<DbSpaceBaseSettings> {
  try {
    const settings = await withDbRetry(() =>
      db
        .select()
        .from(spaceBaseSettingsTable)
        .where(eq(spaceBaseSettingsTable.spaceId, spaceId))
        .then((r) => r[0]),
    );

    if (!settings) {
      throw CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "Space base settings not found",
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
