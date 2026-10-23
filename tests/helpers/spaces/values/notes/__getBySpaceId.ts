import { asc, eq } from "drizzle-orm";

import type { SpaceBase } from "~~/shared/types/spaces/core.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import db from "~~/server/db/index.js";

/**
 * Get all notes of space by spaceId from database
 *
 * @throws error if provided `spaceId` is undefined
 */
export default async function (spaceId: SpaceBase["id"]) {
  if (!spaceId) {
    throw new Error("Space's id not provided");
  }

  const notesDb = await db
    .select()
    .from(notesTable)
    .where(eq(notesTable.spaceId, spaceId))
    .orderBy(asc(notesTable.createdAt), asc(notesTable.id));

  return notesDb;
}
