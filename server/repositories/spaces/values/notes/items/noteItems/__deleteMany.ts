import { and, eq, inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

import db from "~~/server/db/index.js";

/** Delete a strict selection of note items atomically. */
export default async function (
  noteId: DbNoteItem["noteId"],
  noteItemIds: readonly DbNoteItem["id"][],
  runCascadeUpdateTransaction: (tx: Transaction) => Promise<void>,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        const selected = await tx
          .select({
            id: noteItemsTable.id,
          })
          .from(noteItemsTable)
          .where(
            and(
              eq(noteItemsTable.noteId, noteId),
              inArray(noteItemsTable.id, noteItemIds),
            ),
          )
          .for("update");

        if (selected.length !== noteItemIds.length) {
          throw CustomError.create({
            code: CustomError.codes.NOT_FOUND,
            message: "Note item not found",
          });
        }

        await tx
          .delete(noteItemsTable)
          .where(
            and(
              eq(noteItemsTable.noteId, noteId),
              inArray(noteItemsTable.id, noteItemIds),
            ),
          );
        await runCascadeUpdateTransaction(tx);
      }),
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
