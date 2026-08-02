import { logger } from "#imports";

import type { DbNoteValue } from "~~/server/types/notesValues.js";
import type { RepositoryResult } from "~~/server/types/repository.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import db from "~~/server/db/index.js";

import __runCreateMultipleTransaction from "./__runCreateMultipleTransaction.js";

/**
 * Create notesValues
 *
 * @param toCreate - list of notesValues to create
 */
export default async function (toCreate: DbNoteValue[]): RepositoryResult<{
  success: true;
}> {
  try {
    await db.transaction(async (tx) => {
      const createTransaction = await __runCreateMultipleTransaction(
        tx,
        toCreate,
      );
      if (createTransaction.error) {
        throw createTransaction.error;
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
