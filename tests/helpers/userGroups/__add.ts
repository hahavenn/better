import { userGroupsTable } from "~~/server/db/schemas/userGroups.js";

import db from "~~/server/db/index.js";
/**
 * Prepare a valid membership for integration and browser scenarios.
 *
 * @param userId - Existing test account
 * @param groupId - Existing test group
 */
export default async function (userId: string, groupId: string) {
  await db
    .insert(userGroupsTable)
    .values({
      groupId,
      userId,
    })
    .onConflictDoNothing();
}
