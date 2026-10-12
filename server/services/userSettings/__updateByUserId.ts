import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbUser } from "~~/server/types/user.js";
import type {
  UserSettings,
  UserSettingsUpdate,
} from "~~/shared/types/users.js";

import UserSettingsRepository from "~~/server/repositories/userSettings/index.js";

/**
 * Update and return public settings for a user
 *
 * @param userId - Authenticated user ID
 * @param toUpdate - Validated settings fields
 * @return Updated public settings or a repository error
 */
export default async function (
  userId: DbUser["id"],
  toUpdate: UserSettingsUpdate,
): RepositoryResult<UserSettings> {
  const result = await UserSettingsRepository.updateByUserId(userId, toUpdate);
  if (result.error) {
    return result;
  }

  const settings: UserSettings = {
    animationsDisabled: result.data.animationsDisabled,
  };
  return {
    data: settings,
  };
}
