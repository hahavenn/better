import type { UserGroupId } from "~~/shared/types/userGroups.js";

import UserGroupsRepository from "~~/server/repositories/userGroups/index.js";

/**
 * Add an account to an existing group idempotently.
 *
 * @param userId - Existing account to grant membership
 * @param groupId - Existing group UUID
 * @return Membership persistence result
 */
export default async function (userId: string, groupId: UserGroupId) {
  return await UserGroupsRepository.add(userId, groupId);
}
