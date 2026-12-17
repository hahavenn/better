import { eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbSpaceBaseSettings } from "~~/server/types/spaces/baseSettings.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { spaceBaseSettingsTable } from "~~/server/db/schemas/spaceBaseSettings.js";

/**
 * Run transaction of updating space base settings by `spaceId`
 */
export default async function (
  tx: Transaction,
  spaceId: DbSpaceBaseSettings["spaceId"],
  toUpdate: {
    [K in keyof Omit<DbSpaceBaseSettings, "spaceId">]?:
      | DbSpaceBaseSettings[K]
      | undefined;
  },
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      tx
        .update(spaceBaseSettingsTable)
        .set(toUpdate)
        .where(eq(spaceBaseSettingsTable.spaceId, spaceId)),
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
    if (CustomError.check(error)) {
      return {
        error,
      };
    }

    if (isPostgreSQLError(error)) {
      switch (error.cause.code) {
        case "40001":
        case "40P01": {
          throw error;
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
