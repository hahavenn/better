import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

/**
 * Run transaction of creating new note items
 */
export default async function (
  tx: Transaction,
  toCreate: DbNoteItem[],
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() => tx.insert(noteItemsTable).values(toCreate));

    return {
      data: {
        success: true,
      },
    };
  } catch (error) {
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
