import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbNoteWithValues } from "~~/server/types/workspaces/values/notes/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import NotesValuesRepository from "./values/notesValues/index.js";

/**
 * Run transaction of creating new notes with notesValues
 */
export default async function (
  tx: Transaction,
  toCreate: DbNoteWithValues[],
): RepositoryResult<{
  success: true;
}> {
  try {
    const notes = toCreate.map(({ values, ...note }) => note);
    const allValues = toCreate.flatMap(({ values }) => values);

    await withDbRetry(() => tx.insert(notesTable).values(notes));

    if (allValues.length > 0) {
      const notesValuesTransaction =
        await NotesValuesRepository.runCreateMultipleTransaction(tx, allValues);
      if (notesValuesTransaction.error) {
        throw notesValuesTransaction.error;
      }
    }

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
