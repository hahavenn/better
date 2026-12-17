import type { RepositoryResult } from "~~/server/types/repository.js";
import type { UserAvatar } from "~~/shared/types/profile.js";

import UserProfilesRepository from "~~/server/repositories/userProfiles/index.js";

/**
 * Read only the current owner's avatar metadata.
 *
 * @param userId - Authenticated owner.
 * @return Metadata or null when no photo has been saved.
 */
export default async function (
  userId: string,
): RepositoryResult<UserAvatar | null> {
  return await UserProfilesRepository.getAvatar(userId);
}
