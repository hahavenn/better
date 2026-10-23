import { eq } from "drizzle-orm";

import type { DbNotesSettings } from "~~/server/types/spaces/settings/notes.js";

import { spaceNotesSettingsTable } from "~~/server/db/schemas/spaceNotesSettings.js";

import db from "~~/server/db/index.js";

/**
 * Get notes space settings by space id from database
 *
 * @returns settings row or `null` when there is no settings row for the space
 */
export default async function (
  spaceId: string,
): Promise<DbNotesSettings | null> {
  const settingsDb = await db
    .select()
    .from(spaceNotesSettingsTable)
    .where(eq(spaceNotesSettingsTable.spaceId, spaceId));

  return settingsDb[0] ?? null;
}
