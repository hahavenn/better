import type { UserProfile } from "~~/shared/types/profile.js";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "../api/index.js";

/**
 * Read the authenticated owner's complete profile.
 *
 * @param Cookie - Authenticated test session
 * @return Public profile DTO
 */
export default async function (Cookie: string): Promise<UserProfile> {
  const response = await ApiHelper.fetch(USERS_ENDPOINTS.ME.PROFILE, {
    headers: {
      Cookie,
    },
  });
  if (!response.ok) {
    throw new Error(`Profile read failed: ${response.status}`);
  }
  return response.json();
}
