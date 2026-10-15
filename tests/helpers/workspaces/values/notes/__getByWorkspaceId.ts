import { asc, eq } from "drizzle-orm";

import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import db from "~~/server/db/index.js";

/**
 * Get all notes of workspace by workspaceId from database
 *
 * @throws error if provided `workspaceId` is undefined
 */
export default async function (workspaceId: WorkspaceBase["id"]) {
  if (!workspaceId) {
    throw new Error("Workspace's id not provided");
  }

  const notesDb = await db
    .select()
    .from(notesTable)
    .where(eq(notesTable.workspaceId, workspaceId))
    .orderBy(asc(notesTable.createdAt), asc(notesTable.id));

  return notesDb;
}
