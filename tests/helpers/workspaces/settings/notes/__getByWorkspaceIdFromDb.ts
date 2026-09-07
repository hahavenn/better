import { eq } from "drizzle-orm";

import type { DbNotesSettings } from "~~/server/types/workspaces/settings/notes.js";

import { workspaceNotesSettingsTable } from "~~/server/db/schemas/workspaceNotesSettings.js";

import db from "~~/server/db/index.js";

/**
 * Get notes workspace settings by workspace id from database
 *
 * @returns settings row or `null` when there is no settings row for the workspace
 */
export default async function (
  workspaceId: string,
): Promise<DbNotesSettings | null> {
  const settingsDb = await db
    .select()
    .from(workspaceNotesSettingsTable)
    .where(eq(workspaceNotesSettingsTable.workspaceId, workspaceId));

  return settingsDb[0] ?? null;
}
