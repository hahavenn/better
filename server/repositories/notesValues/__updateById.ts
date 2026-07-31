import { isSQLiteError, logger } from "#imports";
import { eq } from "drizzle-orm";

import LOG_TYPES from "~~/server/constants/logs.js";

import db from "~~/server/db/index.js";
import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

import type { DbNoteValue } from "~~/server/types/notesValues.js";
import type { RepositoryResult } from "~~/server/types/repository.js";

import type { NoteValueDataToUpdate } from "~~/shared/types/notesValues.js";

import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Update noteValue by given id
 */
export default async function(
  id: DbNoteValue['id'],
  toUpdate: NoteValueDataToUpdate
): RepositoryResult<{ success: true }> {
  try {
    await db
      .update(notesValuesTable)
      .set(toUpdate)
      .where(eq(notesValuesTable.id, id))
      .returning({ id: notesValuesTable.id })
      .then(r => r[0])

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