import { eq } from "drizzle-orm";

import type { NoteValueBase } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

import db from "~~/server/db/index.js";

/**
 * Get note value by id from database
 *
 * @throws error if provided id is undefined
 * @throws error if no note value found
 */
export default async function (id?: NoteValueBase["id"]) {
  if (!id) {
    throw new Error("Note value's id not provided");
  }

  const notesValuesDb = await db
    .select()
    .from(notesValuesTable)
    .where(eq(notesValuesTable.id, id));

  const noteValue = notesValuesDb[0];
  if (!noteValue) {
    throw new Error("Note value not found");
  }

  return noteValue;
}
