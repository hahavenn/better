import { eq } from "drizzle-orm";

import { userProfilesTable } from "~~/server/db/schemas/userProfiles.js";

import db from "~~/server/db/index.js";

/**
 * Inspect the persisted profile in the dedicated test database.
 *
 * @param userId - Profile owner
 * @return Stored row or undefined before the first save
 */
export default async function (userId: string) {
  return (
    await db
      .select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.userId, userId))
  )[0];
}
