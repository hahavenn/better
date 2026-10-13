import { eq } from "drizzle-orm";

import type { DbUserSettings } from "~~/server/types/userSettings.js";

import { userSettingsTable } from "~~/server/db/schemas/userSettings.js";

import db from "~~/server/db/index.js";

/**
 * Get user settings directly from the test database
 *
 * @param userId - Settings owner
 * @return Stored settings when present
 */
export default async function (userId: DbUserSettings["userId"]) {
  return await db
    .select()
    .from(userSettingsTable)
    .where(eq(userSettingsTable.userId, userId))
    .then((rows) => rows[0]);
}
