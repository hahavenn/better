import { eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNotesSettings } from "~~/server/types/spaces/settings/notes.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { spaceNotesSettingsTable } from "~~/server/db/schemas/spaceNotesSettings.js";

import db from "~~/server/db/index.js";

/**
 * Get space notes settings by `spaceId`
 */
export default async function (
  spaceId: DbNotesSettings["spaceId"],
): RepositoryResult<DbNotesSettings> {
  try {
    const settings = await withDbRetry(() =>
      db
        .select()
        .from(spaceNotesSettingsTable)
        .where(eq(spaceNotesSettingsTable.spaceId, spaceId))
        .then((r) => r[0]),
    );

    if (!settings) {
      throw CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "Space notes settings not found",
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
