import { inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

/**
 * Reset `complete` for values belonging to the provided notes.
 *
 * @description Used when notes switch to `canBeComplete: false`. Every value
 * reset and timestamp update runs inside the triggering note transaction.
 *
 * @param tx - Transaction that owns the checklist update
 * @param noteIds - Note ids whose values must become incomplete
 * @param updatedAt - One timestamp for every reset value
 */
export default async function (
  tx: Transaction,
  noteIds: readonly DbNote["id"][],
  updatedAt: DbNoteItem["updatedAt"],
): RepositoryResult<{
  success: true;
}> {
  if (noteIds.length === 0) {
    return {
      data: {
        success: true,
      },
    };
  }

  try {
    await withDbRetry(() =>
      tx
        .update(noteItemsTable)
        .set({
          complete: false,
          updatedAt,
        })
        .where(inArray(noteItemsTable.noteId, noteIds)),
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
