import { eq } from "drizzle-orm";

import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";

import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import db from "~~/server/db/index.js";

/**
 * Get workspace by id from database
 *
 * @throws error if provided id is undefined
 * @throws error if no workspace found
 */
export default async function (id?: WorkspaceBase["id"]) {
  if (!id) {
    throw new Error("Workspace's id not provided");
  }

  const workspacesDb = await db
    .select()
    .from(workspacesTable)
    .where(eq(workspacesTable.id, id));

  const workspace = workspacesDb[0];
  if (!workspace) {
    throw new Error("Workspace not found");
  }

  return workspace;
}
