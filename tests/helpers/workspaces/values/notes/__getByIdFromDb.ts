import { eq } from "drizzle-orm";

import type { NoteBase } from "~~/shared/types/workspaces/values/notes/index.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import db from "~~/server/db/index.js";

/**
 * Get note by id from database
 *
 * @throws error if provided id is undefined
 * @throws error if no note found
 */
export default async function (id?: NoteBase["id"]) {
  if (!id) {
    throw new Error("Note's id not provided");
  }

  const notesDb = await db
    .select()
    .from(notesTable)
    .where(eq(notesTable.id, id));

  const note = notesDb[0];
  if (!note) {
    throw new Error("Note not found");
  }

  return note;
}
