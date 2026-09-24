import type { WorkspaceBaseSettings } from "~~/shared/types/workspaces/baseSettings.js";

/**
 * Default base workspace settings
 *
 * @description
 * Applied when a new workspace is created
 */
export const DEFAULT_BASE_SETTINGS: WorkspaceBaseSettings = {
  pinned: false,
};
