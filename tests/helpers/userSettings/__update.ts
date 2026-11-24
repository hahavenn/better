import type { UserSettings } from "~~/shared/types/users.js";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "../api/index.js";

/**
 * Persist valid user settings for scenario preparation.
 *
 * @param Cookie - Authenticated test session
 * @param settings - Settings to change
 * @return Complete authoritative settings
 */
export default async function (
  Cookie: string,
  settings: Partial<UserSettings>,
): Promise<UserSettings> {
  const response = await ApiHelper.fetch(USERS_ENDPOINTS.ME.SETTINGS, {
    method: "PATCH",
    headers: {
      Cookie,
    },
    body: JSON.stringify(settings),
  });
  if (!response.ok) {
    throw new Error(`Settings update failed: ${response.status}`);
  }
  return response.json();
}
