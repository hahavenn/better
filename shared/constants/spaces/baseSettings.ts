import type { SpaceBaseSettings } from "~~/shared/types/spaces/baseSettings.js";

/**
 * Default base space settings
 *
 * @description
 * Applied when a new space is created
 */
export const DEFAULT_BASE_SETTINGS: SpaceBaseSettings = {
  deleteRequiresPassword: false,
  pinned: false,
};
