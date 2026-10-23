import { and, eq } from "drizzle-orm";

import type { NoteBase } from "~~/shared/types/spaces/values/notes/index.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import db from "~~/server/db/index.js";

/**
 * Ensure that a note with the given id, or name in the given space does NOT exist in the database
 */
export default async function (
  where:
    | {
        id: NonNullable<NoteBase["id"]>;
      }
    | {
        name: NonNullable<NoteBase["name"]>;
        spaceId: NonNullable<NoteBase["spaceId"]>;
      },
) {
  const equal =
    "id" in where
      ? eq(notesTable.id, where.id)
      : and(
          eq(notesTable.name, where.name),
          eq(notesTable.spaceId, where.spaceId),
        );

  const notesDb = await db.select().from(notesTable).where(equal);

  if (notesDb.length > 0) {
    throw new Error("Note should not be created");
  }
}
