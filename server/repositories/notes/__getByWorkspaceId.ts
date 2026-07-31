import { isSQLiteError, logger } from "#imports";
import { eq } from "drizzle-orm";

import LOG_TYPES from "~~/server/constants/logs.js";

import db from "~~/server/db/index.js";
import { notesTable } from "~~/server/db/schemas/notes.js";
import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

import type { DbNote, DbNoteWithValues } from "~~/server/types/notes.js";
import type { RepositoryResult } from "~~/server/types/repository.js";

import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Get notes by workspaceId
 */
export default async function(
  workspaceId: DbNote['workspaceId']
): RepositoryResult<DbNoteWithValues[]> {
  try {
    const dbResult = await db
      .select()
      .from(notesTable)
      .leftJoin(
        notesValuesTable,
        eq(notesTable.id, notesValuesTable.noteId)
      )
      .where(
        eq(notesTable.workspaceId, workspaceId)
      )

    const notes: DbNoteWithValues[] = []

    for(const r of dbResult) {
      let note = notes.find(n => n.id === r.notes?.id)
      if(!note) {
        notes.push({ ...r.notes, values: [] })
        note = notes.find(n => n.id === r.notes?.id)
      }

      const noteValue = r.notesValues
      if(!noteValue) continue

      note?.values.push(noteValue)
    }

    return { data: notes }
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