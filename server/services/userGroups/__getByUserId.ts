import UserGroupsRepository from "~~/server/repositories/userGroups/index.js";

/**
 * Get current group identifiers for one account.
 *
 * @param userId - Account to inspect
 * @return Repository result with current memberships
 */
export default async function (userId: string) {
  return await UserGroupsRepository.getByUserId(userId);
}
