import { eq, getTableColumns } from "drizzle-orm";

import type { DbWorkspaceWithBaseSettings } from "~~/server/types/workspaces/index.js";
import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";

import { workspaceBaseSettingsTable } from "~~/server/db/schemas/workspaceBaseSettings.js";
import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import db from "~~/server/db/index.js";

/**
 * Get workspace by id from database (with its base settings)
 *
 * @description
 * The base settings table is inner-joined: every workspace always has its
 * base settings row (created in the same transaction)
 *
 * @throws error if provided id is undefined
 * @throws error if no workspace found
 */
export default async function (
  id?: WorkspaceBase["id"],
): Promise<DbWorkspaceWithBaseSettings> {
  if (!id) {
    throw new Error("Workspace's id not provided");
  }

  const workspacesDb = await db
    .select({
      ...getTableColumns(workspacesTable),
      baseSettings: {
        pinned: workspaceBaseSettingsTable.pinned,
      },
    })
    .from(workspacesTable)
    .innerJoin(
      workspaceBaseSettingsTable,
      eq(workspaceBaseSettingsTable.workspaceId, workspacesTable.id),
    )
    .where(eq(workspacesTable.id, id));

  const workspace = workspacesDb[0];
  if (!workspace) {
    throw new Error("Workspace not found");
  }

  return workspace;
}
