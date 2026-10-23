import { eq } from "drizzle-orm";

import { spaceNotesSettingsTable } from "~~/server/db/schemas/spaceNotesSettings.js";

import db from "~~/server/db/index.js";

/**
 * Ensure that notes space settings for the given space do NOT exist in the database
 */
export default async function (spaceId: string) {
  const settingsDb = await db
    .select()
    .from(spaceNotesSettingsTable)
    .where(eq(spaceNotesSettingsTable.spaceId, spaceId));

  if (settingsDb.length > 0) {
    throw new Error("Notes space settings should not be created");
  }
}
