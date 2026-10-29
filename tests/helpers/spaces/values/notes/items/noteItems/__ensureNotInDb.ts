import { and, eq } from "drizzle-orm";

import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

import db from "~~/server/db/index.js";

/**
 * Ensure that a note item with the given id, or value in the given note does NOT exist in the database
 */
export default async function (
  where:
    | {
        id: NoteItemBase["id"];
      }
    | {
        noteId: NoteItemBase["noteId"];
        value: string;
      },
) {
  const equal =
    "id" in where
      ? eq(noteItemsTable.id, where.id)
      : and(
          eq(noteItemsTable.noteId, where.noteId),
          eq(noteItemsTable.value, where.value),
        );

  const noteItemsDb = await db.select().from(noteItemsTable).where(equal);

  if (noteItemsDb.length > 0) {
    throw new Error("Note item should not be created");
  }
}
