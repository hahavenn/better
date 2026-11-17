import type { RepositoryResult } from "~~/server/types/repository.js";
import type { UserProfile } from "~~/shared/types/profile.js";

import UserProfilesRepository from "~~/server/repositories/userProfiles/index.js";

import __toProfile from "./__toProfile.js";

/**
 * Get the authenticated owner's complete profile.
 *
 * @param userId - Authenticated owner
 * @return Complete profile DTO or a safe persistence error
 */
export default async function (userId: string): RepositoryResult<UserProfile> {
  const result = await UserProfilesRepository.getByUserId(userId);
  if (result.error) {
    return result;
  }
  return {
    data: __toProfile(result.data),
  };
}
