import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { DbNote } from "~~/server/types/notes.js";
import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import NotesValuesRepository from "../notesValues/index.js";

/**
 * Run transaction of creating new notes with notesValues
 */
export default async function (
  tx: Transaction,
  toCreate: {
    notes: DbNote[];
    notesValues: Parameters<
      typeof NotesValuesRepository.runCreateMultipleTransaction
    >[1];
  },
): RepositoryResult<{
  success: true;
}> {
  const { notes, notesValues } = toCreate;

  try {
    await withDbRetry(() => tx.insert(notesTable).values(notes));
    if (notesValues.length > 0) {
      const notesValuesTransaction =
        await NotesValuesRepository.runCreateMultipleTransaction(
          tx,
          notesValues,
        );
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

    if (isSQLiteError(error)) {
      switch (error.cause.code) {
        case "SQLITE_BUSY": {
          throw error;
        }
        default: {
          logger(error.cause.code, {
            type: LOG_TYPES.SQLITE,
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
