import { eq } from "drizzle-orm";

import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";

import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import db from "~~/server/db/index.js";

/**
 * Ensure that a workspace with the given id, name or description does NOT exist in the database
 */
export default async function (
  where:
    | {
        name: NonNullable<WorkspaceBase["name"]>;
      }
    | {
        description: NonNullable<WorkspaceBase["description"]>;
      }
    | {
        id: WorkspaceBase["id"];
      },
) {
  const equal =
    "id" in where
      ? eq(workspacesTable.id, where.id)
      : "name" in where
        ? eq(workspacesTable.name, where.name)
        : eq(workspacesTable.description, where.description);

  const workspacesDb = await db.select().from(workspacesTable).where(equal);

  if (workspacesDb.length > 0) {
    throw new Error("Workspace should not be created");
  }
}
