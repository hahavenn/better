import { and, eq } from "drizzle-orm";

import type { NoteBase } from "~~/shared/types/notes.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import db from "~~/server/db/index.js";

/**
 * Ensure that a note with the given name in the given workspace does NOT exist in the database
 */
export default async function (where: {
  name: NonNullable<NoteBase["name"]>;
  workspaceId: NonNullable<NoteBase["workspaceId"]>;
}) {
  const notesDb = await db
    .select()
    .from(notesTable)
    .where(
      and(
        eq(notesTable.name, where.name),
        eq(notesTable.workspaceId, where.workspaceId),
      ),
    );

  if (notesDb.length > 0) {
    throw new Error("Note should not be created");
  }
}
