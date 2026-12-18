import type { SpaceSettingsRepositoryMap } from "~~/server/types/spaces/registrations.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import NotesSettingsRepository from "~~/server/repositories/spaces/settings/notes/index.js";

/**
 * Settings adapters per space type
 *
 * @description
 * Single registration point for space type settings: a space type with
 * settings adds one entry here (its keys and repository operations) and the
 * space services pick it up by type. Core types register their adapter
 * directly; future plugin types register theirs the same way (their settings
 * repository ships with the plugin package)
 */
const __settingsRepositoryMap: SpaceSettingsRepositoryMap = {
  [SPACE_TYPES.NOTES]: NotesSettingsRepository,
};
export default __settingsRepositoryMap;
