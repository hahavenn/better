import { eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import db from "~~/server/db/index.js";

import NotesValuesRepository from "./values/notesValues/index.js";

/**
 * Delete note and all relative data by provided `noteId`
 *
 * @param noteId id of note to delete
 * @param runCascadeUpdateTransaction - optional callback to cascade `updatedAt`
 * up the hierarchy (e.g. touch the parent workspace) within the same transaction
 */
export default async function (
  noteId: DbNote["id"],
  runCascadeUpdateTransaction?: (tx: Transaction) => Promise<void>,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        // Select the note first: its notesValues and 'afterId' references
        // from other notes must be handled before the note is removed
        const notesToDelete = await tx
          .select({
            afterId: notesTable.afterId,
            id: notesTable.id,
          })
          .from(notesTable)
          .where(eq(notesTable.id, noteId));

        const deletedData = notesToDelete[0];

        if (!deletedData) {
          return;
        }

        const valuesDeleteTransactionResult =
          await NotesValuesRepository.runDeleteByNoteIdTransaction(
            tx,
            deletedData.id,
          );
        if (valuesDeleteTransactionResult.error) {
          throw valuesDeleteTransactionResult.error;
        }

        // For remaining notes - remove 'afterId' reference for deleted 'afterId'
        await tx
          .update(notesTable)
          .set({
            afterId: deletedData.afterId,
          })
          .where(eq(notesTable.afterId, deletedData.id));

        await tx.delete(notesTable).where(eq(notesTable.id, noteId));

        if (runCascadeUpdateTransaction) {
          await runCascadeUpdateTransaction(tx);
        }
      }),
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
          return {
            error: {
              code: CustomError.codes.RETRY,
              message: "Try again later",
            },
          };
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
