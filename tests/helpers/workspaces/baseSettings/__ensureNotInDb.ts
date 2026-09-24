import { eq } from "drizzle-orm";

import { workspaceBaseSettingsTable } from "~~/server/db/schemas/workspaceBaseSettings.js";

import db from "~~/server/db/index.js";

/**
 * Ensure that base workspace settings for the given workspace do NOT exist in the database
 */
export default async function (workspaceId: string) {
  const settingsDb = await db
    .select()
    .from(workspaceBaseSettingsTable)
    .where(eq(workspaceBaseSettingsTable.workspaceId, workspaceId));

  if (settingsDb.length > 0) {
    throw new Error("Workspace base settings should not exist");
  }
}
