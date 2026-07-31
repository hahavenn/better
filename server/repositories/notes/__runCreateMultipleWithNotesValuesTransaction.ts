import { isSQLiteError, logger } from "#imports";

import LOG_TYPES from "~~/server/constants/logs.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import NotesValuesRepository from "../notesValues/index.js";

import type { DbNote } from "~~/server/types/notes.js";
import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";

import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Run transaction of creating new notes with notesValues
 */
export default async function(
  tx: Transaction,
  toCreate: { 
    notes: DbNote[], 
    notesValues: Parameters<typeof NotesValuesRepository.runCreateMultipleTransaction>[1] 
  }
): RepositoryResult<{ success: true }> {
  const { notes, notesValues } = toCreate

  try {
    await tx.insert(notesTable).values(notes)
    if(notesValues.length > 0) {
      const notesValuesTransaction = await NotesValuesRepository.runCreateMultipleTransaction(tx, notesValues)
      if(notesValuesTransaction.error) throw notesValuesTransaction.error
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