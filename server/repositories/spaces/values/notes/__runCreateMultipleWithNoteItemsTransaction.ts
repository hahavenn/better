import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNoteWithItems } from "~~/server/types/spaces/values/notes/index.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import NoteItemsRepository from "./items/noteItems/index.js";

/**
 * Run transaction of creating new notes with note items
 */
export default async function (
  tx: Transaction,
  toCreate: DbNoteWithItems[],
): RepositoryResult<{
  success: true;
}> {
  try {
    const notes = toCreate.map(({ items, ...note }) => note);
    const allItems = toCreate.flatMap(({ items }) => items);

    await withDbRetry(() => tx.insert(notesTable).values(notes));

    if (allItems.length > 0) {
      const noteItemsTransaction =
        await NoteItemsRepository.runCreateMultipleTransaction(tx, allItems);
      if (noteItemsTransaction.error) {
        throw noteItemsTransaction.error;
      }
    }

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
