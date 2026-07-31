import { isSQLiteError, logger } from "#imports";

import { eq } from "drizzle-orm";

import LOG_TYPES from "~~/server/constants/logs.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbWorkspace } from "~~/server/types/workspaces.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import NotesValuesRepository from "../notesValues/index.js";

/**
 * Run transaction of deleting all notes by `workspaceId`
 */
export default async function(
  tx: Transaction,
  workspaceId: DbWorkspace['id']
): RepositoryResult<{ success: true }> {
  try {
    const deletedIds = await tx
      .delete(notesTable)
      .where(eq(notesTable.workspaceId, workspaceId))
      .returning({ id: notesTable.id })

    // Remove all relative notesValues
    for(const d of deletedIds) {
      const result = await NotesValuesRepository.runDeleteByNoteIdTransaction(
        tx,
        d.id
      )
      if(result.error) throw CustomError.create(result.error)
    }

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