import { and, eq } from "drizzle-orm";

import type { NoteValueBase } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

import db from "~~/server/db/index.js";

/**
 * Ensure that a note value with the given id, or value in the given note does NOT exist in the database
 */
export default async function (
  where:
    | {
        id: NoteValueBase["id"];
      }
    | {
        noteId: NoteValueBase["noteId"];
        value: string;
      },
) {
  const equal =
    "id" in where
      ? eq(notesValuesTable.id, where.id)
      : and(
          eq(notesValuesTable.noteId, where.noteId),
          eq(notesValuesTable.value, where.value),
        );

  const notesValuesDb = await db.select().from(notesValuesTable).where(equal);

  if (notesValuesDb.length > 0) {
    throw new Error("Note value should not be created");
  }
}
