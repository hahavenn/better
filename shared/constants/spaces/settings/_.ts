import type {
  SpaceSettingsByType,
  SpaceSettingsRegistry,
} from "~~/shared/types/spaces/registrations.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import { DEFAULT_NOTES_SETTINGS } from "./notes.js";

/**
 * Default space settings registry
 *
 * @description
 * Maps space type to its default settings. A type without settings has
 * no entry in this map — absence of an entry is a valid state, not an error
 */
const __spaceDefaultSettingsMap: SpaceSettingsRegistry<SpaceSettingsByType> = {
  [SPACE_TYPES.NOTES]: DEFAULT_NOTES_SETTINGS,
};
export default __spaceDefaultSettingsMap;
