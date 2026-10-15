import { eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

/**
 * Run transaction of resetting `complete` of all note's values by noteId
 *
 * @description
 * Used when the note's `canBeComplete` is switched to `false` — all its
 * values lose the complete state within the same transaction as the
 * triggering note update. `updatedAt` of the values is set to the given
 * timestamp of the operation
 *
 * @param tx - transaction to run the update in
 * @param noteId - id of note to reset values' `complete` for
 * @param updatedAt - value to set as `updatedAt` of the reset values
 */
export default async function (
  tx: Transaction,
  noteId: DbNote["id"],
  updatedAt: DbNoteValue["updatedAt"],
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      tx
        .update(notesValuesTable)
        .set({
          complete: false,
          updatedAt,
        })
        .where(eq(notesValuesTable.noteId, noteId)),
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
