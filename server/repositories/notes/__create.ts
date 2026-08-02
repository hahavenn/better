import { logger } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import db from "~~/server/db/index.js";

import __runCreateMultipleWithNotesValuesTransaction from "./__runCreateMultipleWithNotesValuesTransaction.js";

/**
 * Create notes
 *
 * @param toCreate - list of notes to create
 */
export default async function (
  toCreate: Parameters<typeof __runCreateMultipleWithNotesValuesTransaction>[1],
): RepositoryResult<{
  success: true;
}> {
  try {
    await db.transaction(async (tx) => {
      const createTransactionResult =
        await __runCreateMultipleWithNotesValuesTransaction(tx, toCreate);
      if (createTransactionResult.error) {
        throw createTransactionResult.error;
      }
    });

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

    logger(error);
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    };
  }
}
