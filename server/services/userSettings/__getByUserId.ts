import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbUser } from "~~/server/types/user.js";
import type { UserSettings } from "~~/shared/types/users.js";

import UserSettingsRepository from "~~/server/repositories/userSettings/index.js";

/**
 * Get public settings for a user
 *
 * @param userId - Authenticated user ID
 * @return Public settings or a repository error
 */
export default async function (
  userId: DbUser["id"],
): RepositoryResult<UserSettings> {
  const result = await UserSettingsRepository.getByUserId(userId);
  if (result.error) {
    return result;
  }

  const { userId: _userId, ...settings } = result.data;
  return {
    data: settings satisfies UserSettings,
  };
}
