import { eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { DbNote } from "~~/server/types/notes.js";
import type { RepositoryResult } from "~~/server/types/repository.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import db from "~~/server/db/index.js";

import NotesValuesRepository from "../notesValues/index.js";

/**
 * Delete note and all relative data by provided `noteId`
 *
 * @param noteId id of note to delete
 */
export default async function (noteId: DbNote["id"]): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        const deletedData = await tx
          .delete(notesTable)
          .where(eq(notesTable.id, noteId))
          .returning({
            afterId: notesTable.afterId,
            id: notesTable.id,
          })
          .then((r) => r[0]);

        if (!deletedData) {
          return;
        }

        await tx
          .update(notesTable)
          .set({
            afterId: deletedData.afterId,
          })
          .where(eq(notesTable.afterId, deletedData.id));

        const valuesDeleteTransactionResult =
          await NotesValuesRepository.runDeleteByNoteIdTransaction(
            tx,
            deletedData.id,
          );
        if (valuesDeleteTransactionResult.error) {
          throw valuesDeleteTransactionResult.error;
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
