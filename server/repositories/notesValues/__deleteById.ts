import { isSQLiteError, logger } from "#imports";

import { eq } from "drizzle-orm";
import db from "~~/server/db/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

import type { DbNoteValue } from "~~/server/types/notesValues.js";
import type { RepositoryResult } from "~~/server/types/repository.js";

import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Delete noteValue by id
 */
export default async function(
  id: DbNoteValue['id']
): RepositoryResult<{ success: true }> {
  try {
    await db
      .delete(notesValuesTable)
      .where(eq(notesValuesTable.id, id))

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