import type { WorkspaceType } from "~~/shared/types/workspaces/core.ts";

import __workspaceDefaultSettingsMap from "~~/shared/constants/workspaces/settings/_.js";

/**
 * Get default settings of a workspace type
 *
 * @param type - workspace type as string, e.g. from user input or component props
 *
 * @returns default settings object of the type, or `null` when the type has
 * no settings or is unknown
 */
export default function (type: WorkspaceType) {
  const defaultSettings = __workspaceDefaultSettingsMap[type];

  return defaultSettings ?? null;
}
