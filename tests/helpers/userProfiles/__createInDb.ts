import type { UserProfile } from "~~/shared/types/profile.js";

import { userProfilesTable } from "~~/server/db/schemas/userProfiles.js";

import db from "~~/server/db/index.js";

/**
 * Seed a legacy stored profile without current endpoint normalization.
 *
 * @param userId - Existing test user
 * @param data - Stored profile, which may contain old empty entry values
 * @return Completion of the fixture insert
 */
export default async function (userId: string, data: UserProfile) {
  const now = new Date().toISOString();
  await db.insert(userProfilesTable).values({
    ...data,
    userId,
    createdAt: now,
    updatedAt: now,
  });
}
