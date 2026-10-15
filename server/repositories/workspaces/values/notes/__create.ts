import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import db from "~~/server/db/index.js";

import __runCreateMultipleWithNotesValuesTransaction from "./__runCreateMultipleWithNotesValuesTransaction.js";

/**
 * Create notes
 *
 * @param toCreate - list of notes to create
 * @param runCascadeUpdateTransaction - optional callback to cascade `updatedAt`
 * up the hierarchy (e.g. touch the parent workspace) within the same transaction
 */
export default async function (
  toCreate: Parameters<typeof __runCreateMultipleWithNotesValuesTransaction>[1],
  runCascadeUpdateTransaction?: (tx: Transaction) => Promise<void>,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        const createTransactionResult =
          await __runCreateMultipleWithNotesValuesTransaction(tx, toCreate);
        if (createTransactionResult.error) {
          throw createTransactionResult.error;
        }

        if (runCascadeUpdateTransaction) {
          await runCascadeUpdateTransaction(tx);
        }
      }),
    );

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
