import { eq } from "drizzle-orm";

import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

import db from "~~/server/db/index.js";

/**
 * Get note item by id from database
 *
 * @throws error if provided id is undefined
 * @throws error if no note item found
 */
export default async function (id?: NoteItemBase["id"]) {
  if (!id) {
    throw new Error("Note item's id not provided");
  }

  const noteItemsDb = await db
    .select()
    .from(noteItemsTable)
    .where(eq(noteItemsTable.id, id));

  const noteItem = noteItemsDb[0];
  if (!noteItem) {
    throw new Error("Note item not found");
  }

  return noteItem;
}
