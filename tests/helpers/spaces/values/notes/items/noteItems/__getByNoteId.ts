import { asc, eq } from "drizzle-orm";

import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

import db from "~~/server/db/index.js";

/**
 * Get all note items by noteId from database
 *
 * @throws error if provided `noteId` is undefined
 */
export default async function (noteId: NoteItemBase["noteId"]) {
  if (!noteId) {
    throw new Error("Note's id not provided");
  }

  const noteItemsDb = await db
    .select()
    .from(noteItemsTable)
    .where(eq(noteItemsTable.noteId, noteId))
    .orderBy(asc(noteItemsTable.createdAt), asc(noteItemsTable.id));

  return noteItemsDb;
}
