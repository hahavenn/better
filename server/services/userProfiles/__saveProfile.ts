import type { RepositoryResult } from "~~/server/types/repository.js";
import type { UserProfile } from "~~/shared/types/profile.js";

import UserProfilesRepository from "~~/server/repositories/userProfiles/index.js";

import __toProfile from "./__toProfile.js";

/**
 * Save the authenticated owner's complete profile.
 *
 * @param userId - Authenticated owner
 * @param data - Validated and normalized profile
 * @return Complete profile DTO or a safe persistence error
 */
export default async function (
  userId: string,
  data: UserProfile,
): RepositoryResult<UserProfile> {
  const result = await UserProfilesRepository.updateByUserId(userId, data);
  if (result.error) {
    return result;
  }
  return {
    data: __toProfile(result.data),
  };
}
