import { eq } from "drizzle-orm";

import { spaceBaseSettingsTable } from "~~/server/db/schemas/spaceBaseSettings.js";

import db from "~~/server/db/index.js";

/**
 * Ensure that base space settings for the given space do NOT exist in the database
 */
export default async function (spaceId: string) {
  const settingsDb = await db
    .select()
    .from(spaceBaseSettingsTable)
    .where(eq(spaceBaseSettingsTable.spaceId, spaceId));

  if (settingsDb.length > 0) {
    throw new Error("Space base settings should not exist");
  }
}
