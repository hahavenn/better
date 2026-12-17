import type { UserProfile } from "~~/shared/types/profile.js";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "../api/index.js";

/**
 * Save a complete valid profile through the production endpoint.
 *
 * @param Cookie - Authenticated test session
 * @param data - Complete profile update
 * @return Canonical saved profile
 */
export default async function (
  Cookie: string,
  data: UserProfile,
): Promise<UserProfile> {
  const { avatar: _avatar, ...fields } = data;
  const response = await ApiHelper.fetch(USERS_ENDPOINTS.ME.PROFILE, {
    method: "PATCH",
    headers: {
      Cookie,
    },
    body: JSON.stringify(fields),
  });
  if (!response.ok) {
    throw new Error(`Profile update failed: ${response.status}`);
  }
  return response.json();
}
