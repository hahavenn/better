import { expect } from "vitest";

import type { DbUserSettings } from "~~/server/types/userSettings.js";

import getByUserIdFromDb from "./__getByUserIdFromDb.js";

/**
 * Assert that a user's settings are absent from the test database
 *
 * @param userId - Settings owner
 */
export default async function (userId: DbUserSettings["userId"]) {
  await expect(getByUserIdFromDb(userId)).resolves.toBeUndefined();
}
