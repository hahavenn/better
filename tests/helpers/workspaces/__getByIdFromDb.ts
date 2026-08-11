import { eq } from "drizzle-orm";

import type { WorkspaceBase } from "~~/shared/types/workspaces.js";

import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import db from "~~/server/db/index.js";

/**
 * Get workspace by id from database
 */
export default async function (id: WorkspaceBase["id"]) {
  const workspacesDb = await db
    .select()
    .from(workspacesTable)
    .where(eq(workspacesTable.id, id));
  return workspacesDb[0];
}
