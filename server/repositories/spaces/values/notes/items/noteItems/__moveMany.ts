import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import db from "~~/server/db/index.js";

import __runMoveManyTransaction from "./__runMoveManyTransaction.js";

/**
 * Move a strict selection of note items atomically.
 */
export default async function (
  sourceNoteId: DbNoteItem["noteId"],
  noteItemIds: readonly DbNoteItem["id"][],
  targetNoteId: DbNoteItem["noteId"],
  resetComplete: boolean,
  updatedAt: DbNoteItem["updatedAt"],
  runCascadeUpdateTransaction: (tx: Transaction) => Promise<void>,
): RepositoryResult<NoteItemBase[]> {
  try {
    const moved = await withDbRetry(() =>
      db.transaction(async (tx) => {
        const items = await __runMoveManyTransaction(
          tx,
          sourceNoteId,
          noteItemIds,
          targetNoteId,
          resetComplete,
          updatedAt,
        );
        await runCascadeUpdateTransaction(tx);
        return items;
      }),
    );

    return {
      data: moved,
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
        case "40P01":
          return {
            error: {
              code: CustomError.codes.RETRY,
              message: "Try again later",
            },
          };
        default:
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

    logger(error);
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    };
  }
}
