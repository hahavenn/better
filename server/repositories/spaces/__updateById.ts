import { eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { SpaceDataToUpdate } from "~~/shared/types/spaces/core.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { spacesTable } from "~~/server/db/schemas/spaces.js";

import db from "~~/server/db/index.js";

/**
 * Update space by given id
 *
 * @description
 * If `updatedAt` doesn't provided - manually set it to current time
 *
 * @param id - id of space to update
 * @param toUpdate - space data to update
 * @param runSettingsUpdateTransaction - optional callback to update type-specific
 * space settings within the same transaction
 * @param runBaseSettingsUpdateTransaction - optional callback to update base
 * space settings within the same transaction
 */
export default async function (
  id: DbSpace["id"],
  toUpdate: SpaceDataToUpdate,
  runSettingsUpdateTransaction?: (tx: Transaction) => RepositoryResult<{
    success: true;
  }>,
  runBaseSettingsUpdateTransaction?: (tx: Transaction) => RepositoryResult<{
    success: true;
  }>,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        await tx
          .update(spacesTable)
          .set(toUpdate)
          .where(eq(spacesTable.id, id));

        if (runBaseSettingsUpdateTransaction) {
          const baseSettingsUpdateResult =
            await runBaseSettingsUpdateTransaction(tx);
          if (baseSettingsUpdateResult.error) {
            throw baseSettingsUpdateResult.error;
          }
        }

        if (runSettingsUpdateTransaction) {
          const settingsUpdateResult = await runSettingsUpdateTransaction(tx);
          if (settingsUpdateResult.error) {
            throw settingsUpdateResult.error;
          }
        }
      }),
    );

    return {
      data: {
        success: true,
      },
    };
  } catch (error: unknown) {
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
