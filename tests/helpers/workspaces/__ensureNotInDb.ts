import { eq } from "drizzle-orm";

import type { WorkspaceBase } from "~~/shared/types/workspaces.js";

import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import db from "~~/server/db/index.js";

/**
 * Ensure that a workspace with the given name or description does NOT exist in the database
 */
export default async function (
  where:
    | {
        name: NonNullable<WorkspaceBase["name"]>;
      }
    | {
        description: NonNullable<WorkspaceBase["description"]>;
      },
) {
  const workspacesDb = await db
    .select()
    .from(workspacesTable)
    .where(
      "name" in where
        ? eq(workspacesTable.name, where.name)
        : eq(workspacesTable.description, where.description),
    );

  if (workspacesDb.length > 0) {
    throw new Error("Workspace should not be created");
  }
}
