import { asc, eq } from "drizzle-orm";

import type { NoteValueBase } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

import db from "~~/server/db/index.js";

/**
 * Get all notes values of note by noteId from database
 *
 * @throws error if provided `noteId` is undefined
 */
export default async function (noteId: NoteValueBase["noteId"]) {
  if (!noteId) {
    throw new Error("Note's id not provided");
  }

  const notesValuesDb = await db
    .select()
    .from(notesValuesTable)
    .where(eq(notesValuesTable.noteId, noteId))
    .orderBy(asc(notesValuesTable.createdAt), asc(notesValuesTable.id));

  return notesValuesDb;
}
