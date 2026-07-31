import { isSQLiteError, logger } from "#imports";
import { eq } from "drizzle-orm";

import LOG_TYPES from "~~/server/constants/logs.js";

import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

import type { DbNote } from "~~/server/types/notes.js";
import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";

import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Run transaction of deleting notesValues by noteId
 */
export default async function(
  tx: Transaction,
  noteId: DbNote['id']
): RepositoryResult<{ success: true }> {
  try {
    await tx
      .delete(notesValuesTable)
      .where(eq(notesValuesTable.noteId, noteId))

    return { data: { success: true } }
  } catch (error) {
    if(CustomError.check(error)) return { error }

    if(isSQLiteError(error)) switch (error.cause.rawCode) {
      default: {
        logger(error.cause.code, { type: LOG_TYPES.SQLITE })
        return { error: { message: "Fatal", code: CustomError.codes.FATAL } }
      }
    }

    logger(error)
    return { error: { message: "Fatal", code: CustomError.codes.FATAL } }
  }
}