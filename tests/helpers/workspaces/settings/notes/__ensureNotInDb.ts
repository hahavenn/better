import { eq } from "drizzle-orm";

import { workspaceNotesSettingsTable } from "~~/server/db/schemas/workspaceNotesSettings.js";

import db from "~~/server/db/index.js";

/**
 * Ensure that notes workspace settings for the given workspace do NOT exist in the database
 */
export default async function (workspaceId: string) {
  const settingsDb = await db
    .select()
    .from(workspaceNotesSettingsTable)
    .where(eq(workspaceNotesSettingsTable.workspaceId, workspaceId));

  if (settingsDb.length > 0) {
    throw new Error("Notes workspace settings should not be created");
  }
}
