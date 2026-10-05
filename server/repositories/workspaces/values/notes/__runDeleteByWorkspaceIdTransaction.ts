import { eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbWorkspace } from "~~/server/types/workspaces/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import NotesValuesRepository from "./values/notesValues/index.js";

/**
 * Run transaction of deleting all notes by `workspaceId`
 */
export default async function (
  tx: Transaction,
  workspaceId: DbWorkspace["id"],
): RepositoryResult<{
  success: true;
}> {
  try {
    // Select notes of the workspace first: notesValues reference notes,
    // so they must be removed before the notes themselves
    const notesToDelete = await withDbRetry(() =>
      tx
        .select({
          id: notesTable.id,
        })
        .from(notesTable)
        .where(eq(notesTable.workspaceId, workspaceId)),
    );

    // Remove all relative notesValues
    for (const n of notesToDelete) {
      // for DB operations safety delete one-by-one on loop
      // biome-ignore lint/performance/noAwaitInLoops: for DB operations safety
      const result = await NotesValuesRepository.runDeleteByNoteIdTransaction(
        tx,
        n.id,
      );
      if (result.error) {
        throw CustomError.create(result.error);
      }
    }

    await withDbRetry(() =>
      tx.delete(notesTable).where(eq(notesTable.workspaceId, workspaceId)),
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
