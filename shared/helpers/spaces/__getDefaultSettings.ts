import type { SpaceType } from "~~/shared/types/spaces/core";

import __spaceDefaultSettingsMap from "~~/shared/constants/spaces/settings/_.js";

/**
 * Get default settings of a space type
 *
 * @param type - space type as string, e.g. from user input or component props
 *
 * @returns default settings object of the type, or `null` when the type has
 * no settings or is unknown
 */
export default function (type: SpaceType) {
  const defaultSettings = __spaceDefaultSettingsMap[type];

  return defaultSettings ?? null;
}
