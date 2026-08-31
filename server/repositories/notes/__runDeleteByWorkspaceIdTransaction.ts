import { eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbWorkspace } from "~~/server/types/workspaces.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import NotesValuesRepository from "../notesValues/index.js";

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
    const deletedIds = await withDbRetry(() =>
      tx
        .delete(notesTable)
        .where(eq(notesTable.workspaceId, workspaceId))
        .returning({
          id: notesTable.id,
        }),
    );

    // Remove all relative notesValues
    for (const d of deletedIds) {
      // for DB operations safety delete one-by-one on loop
      // biome-ignore lint/performance/noAwaitInLoops: for DB operations safety
      const result = await NotesValuesRepository.runDeleteByNoteIdTransaction(
        tx,
        d.id,
      );
      if (result.error) {
        throw CustomError.create(result.error);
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
