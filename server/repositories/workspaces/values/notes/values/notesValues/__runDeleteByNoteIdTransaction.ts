import { eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

/**
 * Run transaction of deleting notesValues by noteId
 */
export default async function (
  tx: Transaction,
  noteId: DbNote["id"],
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      tx.delete(notesValuesTable).where(eq(notesValuesTable.noteId, noteId)),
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
