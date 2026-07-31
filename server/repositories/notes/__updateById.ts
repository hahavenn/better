import { isSQLiteError, logger } from "#imports";
import { eq } from "drizzle-orm";

import LOG_TYPES from "~~/server/constants/logs.js";

import db from "~~/server/db/index.js";
import { notesTable } from "~~/server/db/schemas/notes.js";

import type { DbNote } from "~~/server/types/notes.js";
import type { RepositoryResult } from "~~/server/types/repository.js";

import type { NoteDataToUpdate } from "~~/shared/types/notes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Update note by given id
 */
export default async function(
  id: DbNote['id'],
  toUpdate: NoteDataToUpdate
): RepositoryResult<{ success: true }> {
  try {
    await db
      .update(notesTable)
      .set(toUpdate)
      .where(eq(notesTable.id, id))
      .returning({ id: notesTable.id })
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