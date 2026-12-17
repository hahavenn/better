import { and, eq } from "drizzle-orm";

import { userGroupsTable } from "~~/server/db/schemas/userGroups.js";

import db from "~~/server/db/index.js";
/**
 * Revoke a test membership without replacing the account's cookie.
 *
 * @param userId - Test account
 * @param groupId - Membership to revoke
 */
export default async function (userId: string, groupId: string) {
  await db
    .delete(userGroupsTable)
    .where(
      and(
        eq(userGroupsTable.userId, userId),
        eq(userGroupsTable.groupId, groupId),
      ),
    );
}
